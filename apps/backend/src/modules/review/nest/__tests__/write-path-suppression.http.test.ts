/**
 * @file apps/backend/src/modules/review/nest/__tests__/write-path-suppression.http.test.ts
 * @description Epic 38 / Story 38-3 suppression matrix: both write routes
 * (`POST /v1/review/result`, `POST /v1/study/handwriting/rate`) against the
 * `fast_casual` and `standard_hsk` tracks and the handwriting and
 * `digital_recognition` dimensions. Real controllers, real `ReviewService` and
 * `HandwritingRatingService`; fixture repositories.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ReviewNestController } = await import("../review-nest.controller.js");
const { HandwritingNestController } = await import("../handwriting-nest.controller.js");
const { ReviewService } = await import("../../services/ReviewService.js");
const { HandwritingRatingService } = await import("../../services/HandwritingRatingService.js");
const { RequireAuthGuard } = await import("../../../../nest/guards/require-auth.guard.js");
const { ReleaseFlagEvaluator, ReleaseFlagGuard } = await import("../../../release-flags/index.js");
const { RequireToneGateGuard } = await import("../../../../nest/guards/require-tone-gate.guard.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { ToneGatePassRepository } =
  await import("../../../../shared/infrastructure/repositories/ToneGatePassRepository.js");
const { ToneGateTokenService } =
  await import("../../../../shared/infrastructure/security/ToneGateTokenService.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const findTrack = vi.fn();
const upsert = vi.fn();
const findByUserAndItem = vi.fn();
const isToneGatePassed = vi.fn();
const activityRecord = vi.fn();

const trackReader = {
  findTrack,
  findCharacterForHandwriting: vi.fn(),
  findWordForHandwriting: vi.fn(),
};

describe("write-path suppression matrix (Story 38-3)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const reviewService = new ReviewService(
      { findByUserAndItem, upsert } as never,
      { record: activityRecord } as never,
      trackReader,
    );
    const moduleRef = await Test.createTestingModule({
      controllers: [ReviewNestController, HandwritingNestController],
      providers: [
        { provide: ReviewService, useValue: reviewService },
        {
          provide: HandwritingRatingService,
          useValue: new HandwritingRatingService(reviewService, trackReader),
        },
        { provide: ToneGatePassRepository, useValue: { isToneGatePassed } },
        { provide: ToneGateTokenService, useValue: new ToneGateTokenService(jwtService) },
        { provide: JwtService, useValue: jwtService },
        // Hermetic: the writing-surface flag is ON; the flag is proved against the database in
        // tests/integration/release-flag-gated-surfaces.test.ts.
        { provide: ReleaseFlagEvaluator, useValue: { isEnabled: async () => true } },
        RequireAuthGuard,
        RequireToneGateGuard,
        ReleaseFlagGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    app.use(cookieParser());
    await app.init();
    server = app.getHttpServer() as Server;
    authHeader = `Bearer ${jwtService.generateAccessToken("user-1")}`;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    isToneGatePassed.mockResolvedValue(true);
    findByUserAndItem.mockResolvedValue(null);
    upsert.mockResolvedValue({});
    trackReader.findCharacterForHandwriting.mockResolvedValue({
      id: "ch_1001",
      isHskHandwritingSubset: true,
    });
  });

  const reviewBody = (skillDimension: string) => ({
    itemType: "character",
    itemId: "ch_1001",
    rating: "good",
    skillDimension,
  });
  const rateBody = {
    itemType: "character",
    itemId: "ch_1001",
    mode: "guided_trace",
    self_grade: "got_it",
  };

  it("POST /v1/review/result rejects handwriting for fast_casual", async () => {
    findTrack.mockResolvedValue("fast_casual");
    const res = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("handwriting"));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("HANDWRITING_SUPPRESSED");
    expect(res.body.message).toBe(ERROR_MESSAGES.HANDWRITING_SUPPRESSED);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("POST /v1/study/handwriting/rate rejects handwriting for fast_casual with the same code", async () => {
    findTrack.mockResolvedValue("fast_casual");
    const res = await request(server)
      .post(ROUTE_PATTERNS.studyHandwritingRate)
      .set("Authorization", authHeader)
      .send(rateBody);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("HANDWRITING_SUPPRESSED");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("POST /v1/review/result still records a non-writing dimension for fast_casual", async () => {
    findTrack.mockResolvedValue("fast_casual");
    const res = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("digital_recognition"));
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it.each(["standard_hsk", null])(
    "a %s learner is unaffected on both routes",
    async (track: string | null) => {
      findTrack.mockResolvedValue(track);
      const review = await request(server)
        .post(ROUTE_PATTERNS.reviewResult)
        .set("Authorization", authHeader)
        .send(reviewBody("handwriting"));
      expect(review.status).toBe(200);
      const rate = await request(server)
        .post(ROUTE_PATTERNS.studyHandwritingRate)
        .set("Authorization", authHeader)
        .send(rateBody);
      expect(rate.status).toBe(200);
      expect(upsert).toHaveBeenCalledTimes(2);
    },
  );

  it("re-admits writing on the next request after a switch to standard_hsk", async () => {
    findTrack.mockResolvedValueOnce("fast_casual").mockResolvedValueOnce("standard_hsk");
    const first = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("handwriting"));
    const second = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("handwriting"));
    expect(first.status).toBe(403);
    expect(second.status).toBe(200);
  });
});
