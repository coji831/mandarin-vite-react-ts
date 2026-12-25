/**
 * @file apps/backend/src/modules/review/nest/__tests__/handwriting-rate.http.test.ts
 * @description Story 36-2 hermetic HTTP contract + guard test for
 * `POST /v1/study/handwriting/rate`: 422 `INVALID_SYLLABUS_OR_SUBSET`, 403
 * `HANDWRITING_SUPPRESSED`, 400 body validation, 200 write, and the
 * `RequireToneGateGuard` wrapping (metadata + a 403 `TONE_GATE_REQUIRED`
 * from the real guard). Real controller, service and guards; fixture repos.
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

const { HandwritingNestController } = await import("../handwriting-nest.controller.js");
const { HandwritingRatingService } = await import("../../services/HandwritingRatingService.js");
const { RequireAuthGuard } = await import("../../../../nest/guards/require-auth.guard.js");
const { RequireToneGateGuard } = await import("../../../../nest/guards/require-tone-gate.guard.js");
const { DenyAdminStudyWriteGuard } =
  await import("../../../../nest/guards/deny-admin-study-write.guard.js");
const { ReleaseFlagEvaluator, ReleaseFlagGuard } = await import("../../../release-flags/index.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { ToneGatePassRepository } =
  await import("../../../../shared/infrastructure/repositories/ToneGatePassRepository.js");
const { ToneGateTokenService } =
  await import("../../../../shared/infrastructure/security/ToneGateTokenService.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const recordRating = vi.fn();
const findTrack = vi.fn();
const findCharacterForHandwriting = vi.fn();
const findWordForHandwriting = vi.fn();
const isToneGatePassed = vi.fn();

const ROUTE = ROUTE_PATTERNS.studyHandwritingRate;
const validBody = {
  itemType: "character",
  itemId: "好",
  mode: "guided_trace",
  self_grade: "got_it",
};

describe("POST /v1/study/handwriting/rate (Story 36-2, hermetic)", () => {
  let app: INestApplication;
  let server: Server;
  let authHeader: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HandwritingNestController],
      providers: [
        {
          provide: HandwritingRatingService,
          useValue: new HandwritingRatingService(
            { recordRating },
            { findTrack, findCharacterForHandwriting, findWordForHandwriting },
          ),
        },
        { provide: ToneGatePassRepository, useValue: { isToneGatePassed } },
        { provide: ToneGateTokenService, useValue: new ToneGateTokenService(jwtService) },
        { provide: JwtService, useValue: jwtService },
        // Hermetic: the writing-surface flag is ON for every case here; the flag itself is proved
        // against the database in tests/integration/release-flag-gated-surfaces.test.ts.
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
    findTrack.mockResolvedValue("standard_hsk");
    findCharacterForHandwriting.mockResolvedValue({ id: "ch_1001", isHskHandwritingSubset: true });
    recordRating.mockResolvedValue({ ok: true });
  });

  it("returns 422 INVALID_SYLLABUS_OR_SUBSET for a non-subset character", async () => {
    findCharacterForHandwriting.mockResolvedValue({ id: "ch_1001", isHskHandwritingSubset: false });
    const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(validBody);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("INVALID_SYLLABUS_OR_SUBSET");
    expect(res.body.message).toBe(ERROR_MESSAGES.INVALID_SYLLABUS_OR_SUBSET);
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("returns 422 for a word containing a non-subset character", async () => {
    findWordForHandwriting.mockResolvedValue({ id: "w_1", characterFlags: [true, false] });
    const res = await request(server)
      .post(ROUTE)
      .set("Authorization", authHeader)
      .send({ ...validBody, itemType: "word", itemId: "w_1" });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("INVALID_SYLLABUS_OR_SUBSET");
  });

  it("returns 403 HANDWRITING_SUPPRESSED on the fast_casual track", async () => {
    findTrack.mockResolvedValue("fast_casual");
    const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(validBody);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("HANDWRITING_SUPPRESSED");
    expect(res.body.message).toBe(ERROR_MESSAGES.HANDWRITING_SUPPRESSED);
    expect(recordRating).not.toHaveBeenCalled();
  });

  it("returns 400 VALIDATION_ERROR for an invalid body", async () => {
    for (const bad of [
      {},
      { ...validBody, itemType: "radical" },
      { ...validBody, itemId: "" },
      { ...validBody, mode: "freehand" },
      { ...validBody, self_grade: "easy" },
    ]) {
      const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(bad);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_ERROR");
    }
  });

  it("returns 200 and writes only the handwriting dimension for a subset character", async () => {
    const res = await request(server).post(ROUTE).set("Authorization", authHeader).send(validBody);
    expect(res.status).toBe(200);
    expect(recordRating).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ skillDimension: "handwriting", rating: "good" }),
    );
  });

  it("returns 401 for a guest", async () => {
    const res = await request(server).post(ROUTE).send(validBody);
    expect(res.status).toBe(401);
  });

  describe("RequireToneGateGuard wrapping", () => {
    it("registers RequireAuthGuard, DenyAdminStudyWriteGuard, ReleaseFlagGuard, then RequireToneGateGuard on the route", () => {
      const guards = Reflect.getMetadata(
        "__guards__",
        HandwritingNestController.prototype.rate,
      ) as unknown[];
      expect(guards).toEqual([
        RequireAuthGuard,
        DenyAdminStudyWriteGuard,
        ReleaseFlagGuard,
        RequireToneGateGuard,
      ]);
    });

    it("returns 403 TONE_GATE_REQUIRED for a learner who has not passed the gate", async () => {
      isToneGatePassed.mockResolvedValue(false);
      const res = await request(server)
        .post(ROUTE)
        .set("Authorization", authHeader)
        .send(validBody);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe("TONE_GATE_REQUIRED");
      expect(recordRating).not.toHaveBeenCalled();
    });
  });
});
