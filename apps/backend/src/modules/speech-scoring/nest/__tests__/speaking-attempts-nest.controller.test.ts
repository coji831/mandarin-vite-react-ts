/**
 * @file apps/backend/src/modules/speech-scoring/nest/__tests__/speaking-attempts-nest.controller.test.ts
 * @description Unit + hermetic HTTP tests for `POST /v1/speaking/attempts`
 * (Epic 31 / Story 31-2): multipart validation before any scoring call, the
 * 200 `ToneGateAttemptResponse` seam response, 504
 * `SPEECH_API_LATENCY_EXCEEDED`, 503 `SCORER_UNAVAILABLE` (never a pass),
 * the `Idempotency-Key` pass-through and the ephemeral-audio wipe (F-02).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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
import { SpeechScoringService } from "../../services/SpeechScoringService.js";
import { SpeakingAttemptsService } from "../../services/SpeakingAttemptsService.js";
import {
  ScorerUnavailableError,
  ScoringLatencyExceededError,
} from "../../services/scorer-errors.js";
import type { ToneScorer } from "../../types/index.js";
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

  function req(headers: Record<string, string> = {}): Request {
    return { headers } as unknown as Request;
  }

  beforeEach(() => {
    service = {
      submitSpeakingAttempt: vi.fn().mockResolvedValue({ status: "in_progress", verdict: VERDICT }),
    };
    controller = new SpeakingAttemptsNestController(service as unknown as SpeakingAttemptsService);
  });

  it("parses the multipart fields and passes the Idempotency-Key header through", async () => {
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
    });
  });

  it("accepts a missing Idempotency-Key header for now (enforcement lands in 31-3)", async () => {
    await controller.submitAttempt(VALID_BODY, VALID_FILE, req());
    expect(service.submitSpeakingAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: undefined }),
    );
  });

  it("maps ScoringLatencyExceededError to the 504 SPEECH_API_LATENCY_EXCEEDED contract", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new ScoringLatencyExceededError(1500));

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req()).then(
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

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req()).then(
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

    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req()).then(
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
      .submitAttempt({ ...VALID_BODY, format: "singing" }, VALID_FILE, req())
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
        {
          provide: SpeakingAttemptsService,
          useFactory: (scoring: SpeechScoringService) => new SpeakingAttemptsService(scoring),
          inject: [SpeechScoringService],
        },
        { provide: JwtService, useValue: { verifyAccessToken: vi.fn() } },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    return app;
  }

  function multipart(
    app: INestApplication,
    fields: Record<string, string | undefined> = {},
    options: { attachAudio?: boolean; idempotencyKey?: string } = {},
  ) {
    let req = request(app.getHttpServer()).post(ROUTE_PATTERNS.speakingAttempts);
    if (options.idempotencyKey !== undefined) {
      req = req.set("Idempotency-Key", options.idempotencyKey);
    }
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
    const app = await boot({ scorer: fixture.scorer });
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

  it("maps format=shadowing to the shadowing scoring mode", async () => {
    const fixture = createFixtureToneScorer({ verdict: VERDICT });
    const app = await boot({ scorer: fixture.scorer });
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
      const app = await boot({ scorer: fixture.scorer });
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
    const app = await boot({ scorer: fixture.scorer });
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
    const app = await boot({ scorer: fixture.scorer, latencyBudgetMs: 20 });
    try {
      const res = await multipart(app);

      expectErrorEnvelope(
        res,
        504,
        "SPEECH_API_LATENCY_EXCEEDED",
        ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
      );
    } finally {
      await app.close();
    }
  });

  it("returns 503 SCORER_UNAVAILABLE with the M1 not-configured binding (never a pass)", async () => {
    const app = await boot({ scorer: new NotConfiguredToneScorer() });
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
    const app = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app);

      expectErrorEnvelope(res, 503, "SCORER_UNAVAILABLE", ERROR_MESSAGES.SCORER_UNAVAILABLE);
      expect(res.body.status).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it("ephemeral audio: no persistence provider is wired and the scorer's audio buffer is wiped", async () => {
    const fixture = createFixtureToneScorer();
    const app = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app);

      expect(res.status).toBe(200);
      expect(fixture.calls).toHaveLength(1);
      const buffer = fixture.calls[0]?.audio.buffer;
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer?.length).toBeGreaterThan(0);
      expect(buffer?.every((byte) => byte === 0)).toBe(true);
      // No persistence: this hermetic module registers only the controller,
      // the scoring seam providers and the JwtService mock — no Prisma,
      // cache or storage provider exists, so a persistence call would fail DI
      // and answer 500. The returned verdict is the only retained artefact.
      expect(res.body).toEqual(expect.objectContaining({ status: "in_progress" }));
    } finally {
      await app.close();
    }
  });
});
