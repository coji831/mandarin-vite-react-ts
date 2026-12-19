/**
 * @file apps/backend/src/modules/study/nest/__tests__/study-queue.http.test.ts
 * @description Route-matrix queue-half HTTP contract test (Epic 35 / Story
 *   35-5; moved Epic 29 AC2) against the real `GET /v1/study/queue` route.
 *
 * Hermetic Nest app (no DB): the real `StudyNestController` + real
 * `OptionalAuthGuard` / `RequireToneGateGuard` + real `StudyQueueService` +
 * real `StudyQueueComposer` run behind fixture providers:
 *   - unpassed registered learner → 403 `TONE_GATE_REQUIRED` with the
 *     `["code","message","requestId"]` envelope keys;
 *   - fixture-passed learner (`PhaseGate.toneGatePassed = true`) → 200 banded
 *     `standard_hsk` queue;
 *   - guest without the signed gate token → 403;
 *   - guest with a valid signed token → 200 `activeTrack: null`, empty blocks;
 *   - invalid limit → 400 `VALIDATION_ERROR`; provider failure → 500
 *     `LOAD_FAILED`.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { StudyNestController } = await import("../study-nest.controller.js");
const { StudyQueueService } = await import("../../services/StudyQueueService.js");
const { PivotStatusService } = await import("../../../progression/services/pivotStatus.js");
const { StudyQueueComposer } = await import("../../services/StudyQueueComposer.js");
const { StudyQueueRepository } = await import("../../repositories/StudyQueueRepository.js");
const { STUDY_CANDIDATE_PROVIDER } = await import("../../types/index.js");
const { OptionalAuthGuard } = await import("../../../../nest/guards/optional-auth.guard.js");
const { RequireToneGateGuard, TONE_GATE_REQUIRED_ERROR } =
  await import("../../../../nest/guards/require-tone-gate.guard.js");
const { AppExceptionFilter } = await import("../../../../nest/exception.filter.js");
const { ToneGatePassRepository } =
  await import("../../../../shared/infrastructure/repositories/ToneGatePassRepository.js");
const { TONE_GATE_TOKEN_COOKIE, ToneGateTokenService } =
  await import("../../../../shared/infrastructure/security/ToneGateTokenService.js");
const { JwtService } = await import("../../../../shared/infrastructure/security/JwtService.js");

const jwtService = new JwtService();
const tokenService = new ToneGateTokenService(jwtService);

/** In-memory PhaseGate fixture state: `toneGatePassed` per user. */
const fixtureToneGatePassed = new Map<string, boolean>([
  ["unpassed-user", false],
  ["passed-user", true],
  ["failing-user", true],
  ["casual-user", true],
  ["casual-unpassed-user", false],
]);

function buildPools(size: number) {
  const make = (prefix: string, skillDimension: string, kind: string, itemType: string) =>
    Array.from({ length: size }, (_, index) => ({
      itemType,
      itemId: `${prefix}-${index}`,
      skillDimension,
      hskLevel: 1,
      kind,
      front: `${prefix}-front-${index}`,
      back: `${prefix}-back-${index}`,
    }));

  return {
    listening_speaking: make("ls", "audio_spoken", "word_production", "word"),
    reading_recognition: make("rr", "digital_recognition", "word_recognition", "word"),
    writing: make("wr", "handwriting", "writing_subset_character", "character"),
  };
}

const findLearnerProfile = vi.fn();
const loadCandidates = vi.fn();
const isToneGatePassed = vi.fn();

describe("GET /v1/study/queue — route-matrix queue half (Story 35-5, hermetic)", () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    // Fixture PhaseGate reads: passed learners are passed, unpassed are not.
    isToneGatePassed.mockImplementation(async (userId: string) =>
      Promise.resolve(fixtureToneGatePassed.get(userId) === true),
    );

    findLearnerProfile.mockImplementation(async (identity: { userId: string }) => {
      if (identity.userId === "failing-user") {
        throw new Error("fixture repository failure");
      }
      if (identity.userId.startsWith("casual-")) {
        return { track: "fast_casual", phase1Passed: true };
      }
      return { track: "standard_hsk", phase1Passed: false };
    });

    // The candidate seam no longer receives the queue limit (F7); the fixture
    // pool is fixed large enough for the 10–50 request range.
    loadCandidates.mockImplementation(async () => Promise.resolve(buildPools(50)));

    const moduleRef = await Test.createTestingModule({
      controllers: [StudyNestController],
      providers: [
        { provide: StudyQueueRepository, useValue: { findLearnerProfile } },
        { provide: STUDY_CANDIDATE_PROVIDER, useValue: { loadCandidates } },
        {
          provide: StudyQueueComposer,
          useFactory: (provider: unknown) => new StudyQueueComposer(provider as never),
          inject: [STUDY_CANDIDATE_PROVIDER],
        },
        { provide: PivotStatusService, useValue: { isPivotReached: async () => false } },
        {
          provide: StudyQueueService,
          useFactory: (repository: unknown, composer: unknown, pivotStatus: unknown) =>
            new StudyQueueService(repository as never, composer as never, pivotStatus as never),
          inject: [StudyQueueRepository, StudyQueueComposer, PivotStatusService],
        },
        { provide: ToneGatePassRepository, useValue: { isToneGatePassed } },
        { provide: ToneGateTokenService, useValue: tokenService },
        { provide: JwtService, useValue: jwtService },
        OptionalAuthGuard,
        RequireToneGateGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    app.use(cookieParser());
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    findLearnerProfile.mockClear();
    loadCandidates.mockClear();
    isToneGatePassed.mockClear();
  });

  function expectErrorEnvelope(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(
      expect.objectContaining({
        code,
        message: expect.any(String),
        requestId: expect.any(String),
      }),
    );
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  function expectToneGateRequired(res: request.Response): void {
    expectErrorEnvelope(res, 403, TONE_GATE_REQUIRED_ERROR.code);
    expect(res.body.message).toBe(ERROR_MESSAGES.TONE_GATE_REQUIRED);
  }

  function bearer(userId: string): string {
    return jwtService.generateAccessToken(userId);
  }

  it("registered learner without toneGatePassed → 403 TONE_GATE_REQUIRED", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Authorization", `Bearer ${bearer("unpassed-user")}`);

    expectToneGateRequired(res);
    expect(isToneGatePassed).toHaveBeenCalledWith("unpassed-user");
    expect(findLearnerProfile).not.toHaveBeenCalled();
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("fixture-passed learner (PhaseGate.toneGatePassed = true) → 200 banded queue", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Authorization", `Bearer ${bearer("passed-user")}`);

    expect(res.status).toBe(200);
    expect(res.body.activeTrack).toBe("standard_hsk");
    expect(res.body.degraded).toBe(false);
    expect(res.body.bands).toHaveLength(3);
    expect(res.body.bands.map((band: { count: number }) => band.count)).toEqual([9, 9, 2]);
    expect(res.body.blocks).toHaveLength(3);
    expect(res.body.blocks.map((block: { items: unknown[] }) => block.items.length)).toEqual([
      9, 9, 2,
    ]);
    expect(res.body.skillWeights).toEqual({
      listening_speaking: { min: 0.4, max: 0.5 },
      reading_recognition: { min: 0.4, max: 0.45 },
      writing: { min: 0.1, max: 0.15 },
    });
    expect(findLearnerProfile).toHaveBeenCalledWith({ userId: "passed-user" });
    expect(isToneGatePassed).toHaveBeenCalledWith("passed-user");
  });

  it("fast_casual learner without toneGatePassed → 403 TONE_GATE_REQUIRED", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Authorization", `Bearer ${bearer("casual-unpassed-user")}`);

    expectToneGateRequired(res);
    expect(findLearnerProfile).not.toHaveBeenCalled();
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("fast_casual learner past the tone gate → 200 spoken-first queue, no writing or grammar", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Authorization", `Bearer ${bearer("casual-user")}`);

    expect(res.status).toBe(200);
    expect(res.body.activeTrack).toBe("fast_casual");
    expect(res.body.skillWeights.writing).toEqual({ min: 0, max: 0 });
    expect(res.body.blocks.map((block: { skillMode: string }) => block.skillMode)).toEqual([
      "listening_speaking",
      "reading_recognition",
    ]);
    expect(res.body.blocks.map((block: { items: unknown[] }) => block.items.length)).toEqual([
      16, 4,
    ]);
    const items = res.body.blocks.flatMap((block: { items: unknown[] }) => block.items) as Array<{
      itemType: string;
      skillDimension: string | null;
    }>;
    expect(items.some((item) => item.skillDimension === "handwriting")).toBe(false);
    expect(items.some((item) => item.itemType === "grammar")).toBe(false);
    expect(loadCandidates).toHaveBeenCalledWith(expect.objectContaining({ includeWriting: false }));
  });

  it("honours the limit bounds 10 and 50 for a passed learner", async () => {
    const minRes = await request(server)
      .get("/v1/study/queue?limit=10")
      .set("Authorization", `Bearer ${bearer("passed-user")}`);
    expect(minRes.status).toBe(200);
    expect(
      minRes.body.bands.reduce((sum: number, band: { count: number }) => sum + band.count, 0),
    ).toBe(10);

    const maxRes = await request(server)
      .get("/v1/study/queue?limit=50")
      .set("Authorization", `Bearer ${bearer("passed-user")}`);
    expect(maxRes.status).toBe(200);
    expect(
      maxRes.body.bands.reduce((sum: number, band: { count: number }) => sum + band.count, 0),
    ).toBe(50);
  });

  it("rejects an out-of-range limit with 400 VALIDATION_ERROR before loading the queue", async () => {
    const res = await request(server)
      .get("/v1/study/queue?limit=9")
      .set("Authorization", `Bearer ${bearer("passed-user")}`);

    expectErrorEnvelope(res, 400, "VALIDATION_ERROR");
    expect(res.body.message).toBe("Failed to validate study queue limit");
    expect(findLearnerProfile).not.toHaveBeenCalled();
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("guest without the signed gate token → 403 TONE_GATE_REQUIRED", async () => {
    const res = await request(server).get("/v1/study/queue");

    expectToneGateRequired(res);
    expect(isToneGatePassed).not.toHaveBeenCalled();
    expect(findLearnerProfile).not.toHaveBeenCalled();
  });

  it("guest with a tampered gate token → 403 TONE_GATE_REQUIRED", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=${tokenService.signToken()}x`);

    expectToneGateRequired(res);
  });

  it("guest with a valid signed token → 200 activeTrack null with empty blocks", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=${tokenService.signToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      activeTrack: null,
      skillWeights: {
        listening_speaking: { min: 0.4, max: 0.5 },
        reading_recognition: { min: 0.4, max: 0.45 },
        writing: { min: 0.1, max: 0.15 },
      },
      bands: [],
      blocks: [],
      degraded: false,
    });
    // Guest path reaches no per-user repository read and no candidate load.
    expect(findLearnerProfile).not.toHaveBeenCalled();
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("maps an unexpected repository failure to 500 LOAD_FAILED", async () => {
    const res = await request(server)
      .get("/v1/study/queue")
      .set("Authorization", `Bearer ${bearer("failing-user")}`);

    expectErrorEnvelope(res, 500, "LOAD_FAILED");
    expect(res.body.message).toBe("Failed to load study queue");
  });
});
