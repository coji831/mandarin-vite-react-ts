/**
 * @file apps/backend/src/modules/review/nest/__tests__/write-path-writing-open.http.test.ts
 * @description Epic 52 / Story 52-1: both write routes (`POST /v1/review/result`,
 * `POST /v1/study/handwriting/rate`) save a handwriting rating for every track,
 * `fast_casual` included. The writing refusal (Epic 38 / Story 38-3) is removed.
 * Real controllers, real `ReviewService` and `HandwritingRatingService`; fixture
 * repositories.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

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
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const upsert = vi.fn();
const findByUserAndItem = vi.fn();
const activityRecord = vi.fn();

const handwritingRepository = {
  findCharacterForHandwriting: vi.fn(),
  findWordForHandwriting: vi.fn(),
};

describe("write paths save handwriting for every track (Story 52-1)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const reviewService = new ReviewService(
      { findByUserAndItem, upsert } as never,
      { record: activityRecord } as never,
    );
    const moduleRef = await Test.createTestingModule({
      controllers: [ReviewNestController, HandwritingNestController],
      providers: [
        { provide: ReviewService, useValue: reviewService },
        {
          provide: HandwritingRatingService,
          useValue: new HandwritingRatingService(reviewService, handwritingRepository),
        },
        { provide: JwtService, useValue: jwtService },
        // Hermetic: the writing-surface flag is ON; the flag is proved against the database in
        // tests/integration/release-flag-gated-surfaces.test.ts.
        { provide: ReleaseFlagEvaluator, useValue: { isEnabled: async () => true } },
        RequireAuthGuard,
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
    findByUserAndItem.mockResolvedValue(null);
    upsert.mockResolvedValue({});
    handwritingRepository.findCharacterForHandwriting.mockResolvedValue({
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

  it("POST /v1/review/result saves a handwriting rating", async () => {
    const res = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("handwriting"));
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it("POST /v1/study/handwriting/rate saves a handwriting rating", async () => {
    const res = await request(server)
      .post(ROUTE_PATTERNS.studyHandwritingRate)
      .set("Authorization", authHeader)
      .send(rateBody);
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it("POST /v1/review/result still records a non-writing dimension", async () => {
    const res = await request(server)
      .post(ROUTE_PATTERNS.reviewResult)
      .set("Authorization", authHeader)
      .send(reviewBody("digital_recognition"));
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledTimes(1);
  });
});
