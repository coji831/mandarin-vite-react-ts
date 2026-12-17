/**
 * @file apps/backend/src/modules/speech-scoring/nest/__tests__/speaking-attempts-nest.controller.test.ts
 * @description Unit + hermetic HTTP tests for `POST /v1/speaking/attempts`
 * (Epic 31 / Story 31-2 + 31-3): multipart validation before any scoring
 * call, the required `Idempotency-Key` header (missing → 400 before any
 * scoring call), replay with the same key → same 200 body with one scorer
 * call and one stored row (no second scoring call, no second quota charge),
 * the 200 `ToneGateAttemptResponse` seam response, 504
 * `SPEECH_API_LATENCY_EXCEEDED`, 503 `SCORER_UNAVAILABLE` (never a pass) and
 * the ephemeral-audio wipe (F-02).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  ServiceUnavailableException,
  type INestApplication,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { Request } from "express";
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { TONE_SCORER } from "../../constants.js";
import { NotConfiguredToneScorer } from "../../services/NotConfiguredToneScorer.js";
import { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";
import { ScoringIdempotencyService } from "../../services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../../services/SpeechScoringService.js";
import { SpeakingAttemptsService } from "../../services/SpeakingAttemptsService.js";
import {
  IdempotencyKeyConflictError,
  ScorerUnavailableError,
  ScoringLatencyExceededError,
} from "../../services/scorer-errors.js";
import type { StoredScoringAttempt, ToneScorer } from "../../types/index.js";
import { SpeakingAttemptsNestController } from "../speaking-attempts-nest.controller.js";
import { createFixtureToneScorer } from "../../__tests__/fixtures/fixtureToneScorer.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

const VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "pass", label: "má" },
  ],
  summary: "Both syllables matched.",
};

const VALID_FILE = {
  originalname: "take.webm",
  mimetype: "audio/webm",
  buffer: Buffer.from("ephemeral-audio-bytes"),
  size: 21,
};

const VALID_BODY = {
  format: "read-aloud",
  drillId: "pair-1",
  drillIndex: "0",
  totalDrills: "2",
  durationMs: "900",
  f0: JSON.stringify([
    { tMs: 0, hz: 200 },
    { tMs: 200, hz: null },
  ]),
};

describe("SpeakingAttemptsNestController (unit)", () => {
  let service: { submitSpeakingAttempt: ReturnType<typeof vi.fn> };
  let controller: SpeakingAttemptsNestController;

  function req(headers: Record<string, string> = {}, userId?: string): Request {
    return { headers, ...(userId !== undefined ? { userId } : {}) } as unknown as Request;
  }

  const KEY_HEADERS = { "idempotency-key": "take-1" };

  beforeEach(() => {
    service = {
      submitSpeakingAttempt: vi.fn().mockResolvedValue({ status: "in_progress", verdict: VERDICT }),
    };
    controller = new SpeakingAttemptsNestController(service as unknown as SpeakingAttemptsService);
  });

  it("parses the multipart fields and passes the Idempotency-Key header and guest owner through", async () => {
    const result = await controller.submitAttempt(
      VALID_BODY,
      VALID_FILE,
      req({ "idempotency-key": "take-1" }),
    );

    expect(result).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(service.submitSpeakingAttempt).toHaveBeenCalledWith({
      format: "read-aloud",
      drillId: "pair-1",
      drillIndex: 0,
      totalDrills: 2,
      durationMs: 900,
      f0: [
        { tMs: 0, hz: 200 },
        { tMs: 200, hz: null },
      ],
      audio: {
        buffer: VALID_FILE.buffer,
        mimeType: "audio/webm",
        filename: "take.webm",
      },
      idempotencyKey: "take-1",
      ownerKey: "guest",
      isGuest: true,
    });
  });

  it("derives the registered owner key from req.userId and trims the Idempotency-Key", async () => {
    await controller.submitAttempt(
      VALID_BODY,
      VALID_FILE,
      req({ "idempotency-key": "  take-9  " }, "user-42"),
    );

    expect(service.submitSpeakingAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "take-9",
        ownerKey: "user:user-42",
        isGuest: false,
      }),
    );
  });

  it("rejects a missing Idempotency-Key header with 400 VALIDATION_ERROR before calling the service", async () => {
    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req()).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to score the take",
    });
    expect(service.submitSpeakingAttempt).not.toHaveBeenCalled();
  });

  it("rejects a blank Idempotency-Key header with 400 VALIDATION_ERROR before calling the service", async () => {
    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req({ "idempotency-key": "   " }))
      .then(
        () => {
          throw new Error("expected rejection");
        },
        (err: unknown) => err,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(service.submitSpeakingAttempt).not.toHaveBeenCalled();
  });

  it("maps IdempotencyKeyConflictError to 400 VALIDATION_ERROR", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new IdempotencyKeyConflictError());

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS)).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to score the take",
    });
  });

  it("maps ScoringLatencyExceededError to the 504 SPEECH_API_LATENCY_EXCEEDED contract", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new ScoringLatencyExceededError(1500));

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS)).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(504);
    expect((error as HttpException).getResponse()).toEqual({
      code: "SPEECH_API_LATENCY_EXCEEDED",
      message: ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
    });
  });

  it("maps ScorerUnavailableError to the 503 SCORER_UNAVAILABLE contract", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new ScorerUnavailableError());

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS)).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getStatus()).toBe(503);
    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      code: "SCORER_UNAVAILABLE",
      message: ERROR_MESSAGES.SCORER_UNAVAILABLE,
    });
  });

  it("maps an unexpected error to the 500 INTERNAL_ERROR contract", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new Error("boom"));

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS)).then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getStatus()).toBe(500);
    expect((error as InternalServerErrorException).getResponse()).toEqual({
      code: "INTERNAL_ERROR",
      message: "Failed to score the take",
    });
  });

  it("rejects invalid input with 400 VALIDATION_ERROR before calling the service", async () => {
    const error = await controller
      .submitAttempt({ ...VALID_BODY, format: "singing" }, VALID_FILE, req(KEY_HEADERS))
      .then(
        () => {
          throw new Error("expected rejection");
        },
        (err: unknown) => err,
      );

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to score the take",
    });
    expect(service.submitSpeakingAttempt).not.toHaveBeenCalled();
  });
});

describe("POST /v1/speaking/attempts HTTP contract (hermetic)", () => {
  async function boot(options: { scorer?: ToneScorer; latencyBudgetMs?: number } = {}) {
    const scorer = options.scorer ?? createFixtureToneScorer().scorer;
    const rows = new Map<string, StoredScoringAttempt>();
    const repository = {
      findByIdempotencyKey: vi.fn(async (key: string) => rows.get(key) ?? null),
      save: vi.fn(async (attempt: StoredScoringAttempt) => {
        if (rows.has(attempt.idempotencyKey)) {
          throw Object.assign(new Error("unique constraint"), { code: "P2002" });
        }
        rows.set(attempt.idempotencyKey, attempt);
        return attempt;
      }),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [SpeakingAttemptsNestController],
      providers: [
        { provide: TONE_SCORER, useValue: scorer },
        {
          provide: SpeechScoringService,
          useFactory: (injected: ToneScorer) =>
            new SpeechScoringService(injected, options.latencyBudgetMs),
          inject: [TONE_SCORER],
        },
        { provide: ScoringAttemptRepository, useValue: repository },
        {
          provide: ScoringIdempotencyService,
          useFactory: (repo: ScoringAttemptRepository) => new ScoringIdempotencyService(repo),
          inject: [ScoringAttemptRepository],
        },
        {
          provide: SpeakingAttemptsService,
          useFactory: (scoring: SpeechScoringService, idempotency: ScoringIdempotencyService) =>
            new SpeakingAttemptsService(scoring, idempotency),
          inject: [SpeechScoringService, ScoringIdempotencyService],
        },
        { provide: JwtService, useValue: { verifyAccessToken: vi.fn() } },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    return { app, rows, repository };
  }

  function multipart(
    app: INestApplication,
    fields: Record<string, string | undefined> = {},
    options: { attachAudio?: boolean; idempotencyKey?: string | null } = {},
  ) {
    let req = request(app.getHttpServer()).post(ROUTE_PATTERNS.speakingAttempts);
    const key = options.idempotencyKey === undefined ? "take-1" : options.idempotencyKey;
    if (key !== null) req = req.set("Idempotency-Key", key);
    for (const [name, value] of Object.entries({ ...VALID_BODY, ...fields })) {
      if (value !== undefined) req = req.field(name, value);
    }
    if (options.attachAudio !== false) {
      req = req.attach("audio", Buffer.from("ephemeral-audio-bytes"), {
        filename: "take.webm",
        contentType: "audio/webm",
      });
    }
    return req;
  }

  function expectErrorEnvelope(
    res: request.Response,
    status: number,
    code: string,
    message: string,
  ): void {
    expect(res.status).toBe(status);
    expect(res.body).toEqual(
      expect.objectContaining({ code, message, requestId: expect.any(String) }),
    );
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("scores a valid multipart take and returns 200 { status: in_progress, verdict }", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows, repository } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, { format: "read-aloud" }, { idempotencyKey: "take-1" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "in_progress",
        verdict: expect.objectContaining({
          syllables: expect.any(Array),
          summary: expect.any(String),
        }),
      });
      expect(fixture.score).toHaveBeenCalledTimes(1);
      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(rows.size).toBe(1);
      const input = fixture.calls[0];
      expect(input).toMatchObject({
        mode: "read-aloud",
        drillId: "pair-1",
        pinyin: "pair-1",
        tonePattern: "",
        f0: [
          { tMs: 0, hz: 200 },
          { tMs: 200, hz: null },
        ],
      });
      expect(input?.audio.filename).toBe("take.webm");
      expect(input?.audio.mimeType).toBe("audio/webm");
    } finally {
      await app.close();
    }
  });

  it("replays the same Idempotency-Key: same 200 body, one scorer call, one stored row", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows, repository } = await boot({ scorer: fixture.scorer });
    try {
      const first = await multipart(app, {}, { idempotencyKey: "take-replay" });
      const second = await multipart(app, {}, { idempotencyKey: "take-replay" });

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
      // No second scoring call and no second quota charge: the guest attempt
      // counter later derives from the stored scored rows only.
      expect(fixture.score).toHaveBeenCalledTimes(1);
      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(rows.size).toBe(1);
    } finally {
      await app.close();
    }
  });

  it("rejects a missing Idempotency-Key header with 400 VALIDATION_ERROR before any scoring call", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows, repository } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, {}, { idempotencyKey: null });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
      expect(fixture.score).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
      expect(rows.size).toBe(0);
    } finally {
      await app.close();
    }
  });

  it("rejects a blank Idempotency-Key header with 400 VALIDATION_ERROR before any scoring call", async () => {
    const fixture = createFixtureToneScorer();
    const { app } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, {}, { idempotencyKey: "   " });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
      expect(fixture.score).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("rejects an Idempotency-Key already stored for another owner with 400 VALIDATION_ERROR", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows } = await boot({ scorer: fixture.scorer });
    try {
      rows.set("taken-key", {
        idempotencyKey: "taken-key",
        ownerKey: "user:someone-else",
        isGuest: false,
        mode: "read-aloud",
        drillId: "pair-1",
        drillIndex: 0,
        totalDrills: 2,
        attemptNumber: 1,
        status: "in_progress",
        verdict: VERDICT,
        failingPairs: [],
        nextStep: null,
        quotaState: null,
      });

      const res = await multipart(app, {}, { idempotencyKey: "taken-key" });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
      expect(fixture.score).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("maps format=shadowing to the shadowing scoring mode", async () => {
    const fixture = createFixtureToneScorer({ verdict: VERDICT });
    const { app } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, { format: "shadowing" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "in_progress", verdict: VERDICT });
      expect(fixture.calls[0]?.mode).toBe("shadowing");
    } finally {
      await app.close();
    }
  });

  const invalidFieldCases: Array<[string, Record<string, string | undefined>]> = [
    ["missing format", { format: undefined }],
    ["invalid format", { format: "singing" }],
    ["empty drillId", { drillId: "   " }],
    ["negative drillIndex", { drillIndex: "-1" }],
    ["non-integer drillIndex", { drillIndex: "1.5" }],
    ["zero totalDrills", { totalDrills: "0" }],
    ["non-numeric durationMs", { durationMs: "abc" }],
    ["negative durationMs", { durationMs: "-5" }],
    ["non-JSON f0", { f0: "not-json" }],
    ["non-array f0", { f0: JSON.stringify({ tMs: 0, hz: 200 }) }],
    ["invalid f0 entry", { f0: JSON.stringify([{ tMs: 0, hz: "high" }]) }],
  ];

  it.each(invalidFieldCases)(
    "rejects %s with 400 VALIDATION_ERROR before any scoring call",
    async (_label, fields) => {
      const fixture = createFixtureToneScorer();
      const { app } = await boot({ scorer: fixture.scorer });
      try {
        const res = await multipart(app, fields);

        expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
        expect(fixture.score).not.toHaveBeenCalled();
      } finally {
        await app.close();
      }
    },
  );

  it("rejects a missing audio file with 400 VALIDATION_ERROR before any scoring call", async () => {
    const fixture = createFixtureToneScorer();
    const { app } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, {}, { attachAudio: false });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
      expect(fixture.score).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("returns 504 SPEECH_API_LATENCY_EXCEEDED when the scorer exceeds the budget", async () => {
    const fixture = createFixtureToneScorer({ delayMs: 80 });
    const { app, rows } = await boot({ scorer: fixture.scorer, latencyBudgetMs: 20 });
    try {
      const res = await multipart(app);

      expectErrorEnvelope(
        res,
        504,
        "SPEECH_API_LATENCY_EXCEEDED",
        ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
      );
      // A rejected scoring call is not stored, so a retry with the same key
      // re-scores.
      expect(rows.size).toBe(0);
    } finally {
      await app.close();
    }
  });

  it("returns 503 SCORER_UNAVAILABLE with the M1 not-configured binding (never a pass)", async () => {
    const { app } = await boot({ scorer: new NotConfiguredToneScorer() });
    try {
      const res = await multipart(app);

      expectErrorEnvelope(res, 503, "SCORER_UNAVAILABLE", ERROR_MESSAGES.SCORER_UNAVAILABLE);
      expect(res.body.status).toBeUndefined();
      expect(res.body.verdict).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it("returns 503 SCORER_UNAVAILABLE when the scorer rejects with an unexpected error", async () => {
    const fixture = createFixtureToneScorer({ error: new Error("vendor exploded") });
    const { app } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app);

      expectErrorEnvelope(res, 503, "SCORER_UNAVAILABLE", ERROR_MESSAGES.SCORER_UNAVAILABLE);
      expect(res.body.status).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it("ephemeral audio: the scorer's audio buffer is wiped and the stored row holds no audio or f0", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app);

      expect(res.status).toBe(200);
      expect(fixture.calls).toHaveLength(1);
      const buffer = fixture.calls[0]?.audio.buffer;
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer?.length).toBeGreaterThan(0);
      expect(buffer?.every((byte) => byte === 0)).toBe(true);

      const stored = rows.get("take-1");
      expect(stored).toBeDefined();
      const persisted = JSON.stringify(stored);
      expect(persisted).not.toContain("ephemeral-audio-bytes");
      expect(Object.keys(stored as object).sort()).not.toContain("audio");
      expect(Object.keys(stored as object).sort()).not.toContain("f0");
      expect(res.body).toEqual(expect.objectContaining({ status: "in_progress" }));
    } finally {
      await app.close();
    }
  });
});
