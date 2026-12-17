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
import cookieParser from "cookie-parser";
import type { Request, Response } from "express";
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import {
  TONE_GATE_GUEST_COOKIE,
  TONE_GATE_GUEST_TTL_SECONDS,
  ToneGateGuestIdentityService,
} from "../../../../shared/infrastructure/security/ToneGateGuestIdentityService.js";
import { TONE_SCORER } from "../../constants.js";
import { NotConfiguredToneScorer } from "../../services/NotConfiguredToneScorer.js";
import { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";
import {
  GuestAttemptBudgetService,
  SPEAKING_SELF_CHECK_NEXT_STEP,
} from "../../services/GuestAttemptBudgetService.js";
import { ScoringIdempotencyService } from "../../services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../../services/SpeechScoringService.js";
import { SpeakingAttemptsService } from "../../services/SpeakingAttemptsService.js";
import {
  IdempotencyKeyConflictError,
  ScorerUnavailableError,
  ScoringLatencyExceededError,
  ToneGateAttemptValidationError,
} from "../../services/scorer-errors.js";
import { FoundationsService } from "../../../foundations/services/FoundationsService.js";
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

const PROMPT_PAIRS = [
  {
    id: "pair-1",
    chinese: "你好",
    dictionaryPinyin: "nǐ hǎo",
    spokenPinyin: "ní hǎo",
    rule: "third-tone sandhi",
    pattern: "3+3",
  },
  {
    id: "pair-2",
    chinese: "妈妈",
    dictionaryPinyin: "mā ma",
    spokenPinyin: "mā ma",
    rule: "neutral tone",
    pattern: "1+0",
  },
];

const foundationsService = {
  getPinyinTonesPool: vi.fn(async () => ({ tonePairs: PROMPT_PAIRS })),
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
  let identity: {
    resolveGuestId: ReturnType<typeof vi.fn>;
    createGuestId: ReturnType<typeof vi.fn>;
    signToken: ReturnType<typeof vi.fn>;
  };
  let controller: SpeakingAttemptsNestController;

  function req(headers: Record<string, string> = {}, userId?: string): Request {
    return {
      headers,
      cookies: {},
      ...(userId !== undefined ? { userId } : {}),
    } as unknown as Request;
  }

  function mockRes(): Response & { cookie: ReturnType<typeof vi.fn> } {
    return { cookie: vi.fn() } as unknown as Response & { cookie: ReturnType<typeof vi.fn> };
  }

  const KEY_HEADERS = { "idempotency-key": "take-1" };

  beforeEach(() => {
    service = {
      submitSpeakingAttempt: vi.fn().mockResolvedValue({ status: "in_progress", verdict: VERDICT }),
    };
    identity = {
      resolveGuestId: vi.fn().mockReturnValue(null),
      createGuestId: vi.fn().mockReturnValue("guest-uuid-1"),
      signToken: vi.fn().mockReturnValue("signed-guest-token"),
    };
    controller = new SpeakingAttemptsNestController(
      service as unknown as SpeakingAttemptsService,
      identity as unknown as ToneGateGuestIdentityService,
    );
  });

  it("parses the multipart fields, passes the Idempotency-Key header and issues the guest identity cookie", async () => {
    const res = mockRes();
    const result = await controller.submitAttempt(
      VALID_BODY,
      VALID_FILE,
      req({ "idempotency-key": "take-1" }),
      res,
    );

    expect(result).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(identity.resolveGuestId).toHaveBeenCalledWith(undefined);
    expect(identity.createGuestId).toHaveBeenCalledTimes(1);
    expect(identity.signToken).toHaveBeenCalledWith("guest-uuid-1");
    expect(res.cookie).toHaveBeenCalledWith(
      TONE_GATE_GUEST_COOKIE,
      "signed-guest-token",
      expect.objectContaining({
        httpOnly: true,
        path: "/",
        maxAge: TONE_GATE_GUEST_TTL_SECONDS * 1000,
      }),
    );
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
      ownerKey: "guest:guest-uuid-1",
      isGuest: true,
    });
  });

  it("reuses the guestId from a valid toneGateGuest cookie without re-issuing it", async () => {
    identity.resolveGuestId.mockReturnValue("existing-guest");
    const res = mockRes();
    await controller.submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res);

    expect(identity.createGuestId).not.toHaveBeenCalled();
    expect(res.cookie).not.toHaveBeenCalled();
    expect(service.submitSpeakingAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ ownerKey: "guest:existing-guest", isGuest: true }),
    );
  });

  it("derives the registered owner key from req.userId, trims the Idempotency-Key and sets no guest cookie", async () => {
    const res = mockRes();
    await controller.submitAttempt(
      VALID_BODY,
      VALID_FILE,
      req({ "idempotency-key": "  take-9  " }, "user-42"),
      res,
    );

    expect(identity.resolveGuestId).not.toHaveBeenCalled();
    expect(res.cookie).not.toHaveBeenCalled();
    expect(service.submitSpeakingAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "take-9",
        ownerKey: "user:user-42",
        isGuest: false,
      }),
    );
  });

  it("rejects a missing Idempotency-Key header with 400 VALIDATION_ERROR before calling the service", async () => {
    const res = mockRes();
    const error = await controller.submitAttempt(VALID_BODY, VALID_FILE, req(), res).then(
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
    const res = mockRes();
    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req({ "idempotency-key": "   " }), res)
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
    const res = mockRes();

    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res)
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
  });

  it("maps ToneGateAttemptValidationError (unknown prompt id) to 400 VALIDATION_ERROR", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new ToneGateAttemptValidationError());
    const res = mockRes();

    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res)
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
  });

  it("maps ScoringLatencyExceededError to the 504 SPEECH_API_LATENCY_EXCEEDED contract", async () => {
    service.submitSpeakingAttempt.mockRejectedValue(new ScoringLatencyExceededError(1500));
    const res = mockRes();

    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res)
      .then(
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
    const res = mockRes();

    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res)
      .then(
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
    const res = mockRes();

    const error = await controller
      .submitAttempt(VALID_BODY, VALID_FILE, req(KEY_HEADERS), res)
      .then(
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
    const res = mockRes();
    const error = await controller
      .submitAttempt({ ...VALID_BODY, format: "singing" }, VALID_FILE, req(KEY_HEADERS), res)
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

const guestIdentity = new ToneGateGuestIdentityService(new JwtService());

describe("POST /v1/speaking/attempts HTTP contract (hermetic)", () => {
  async function boot(
    options: { scorer?: ToneScorer; latencyBudgetMs?: number; registeredUserId?: string } = {},
  ) {
    const scorer = options.scorer ?? createFixtureToneScorer().scorer;
    const rows = new Map<string, StoredScoringAttempt>();
    const createdAtByKey = new Map<string, Date>();
    const repository = {
      findByIdempotencyKey: vi.fn(async (key: string) => rows.get(key) ?? null),
      save: vi.fn(async (attempt: StoredScoringAttempt) => {
        if (rows.has(attempt.idempotencyKey)) {
          throw Object.assign(new Error("unique constraint"), { code: "P2002" });
        }
        rows.set(attempt.idempotencyKey, attempt);
        createdAtByKey.set(attempt.idempotencyKey, new Date());
        return attempt;
      }),
      findScoredGateAttemptNumbersSince: vi.fn(async () => []),
      countScoredAttemptsSince: vi.fn(
        async (ownerKey: string, mode: string, since: Date) =>
          [...rows.values()].filter(
            (row) =>
              row.ownerKey === ownerKey &&
              row.mode === mode &&
              row.status !== "self_check" &&
              (createdAtByKey.get(row.idempotencyKey) ?? new Date(0)) >= since,
          ).length,
      ),
    };
    const verifyAccessToken = options.registeredUserId
      ? vi.fn(() => ({ userId: options.registeredUserId }))
      : vi.fn(() => {
          throw new Error("no token");
        });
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
          provide: GuestAttemptBudgetService,
          useFactory: (repo: ScoringAttemptRepository) => new GuestAttemptBudgetService(repo),
          inject: [ScoringAttemptRepository],
        },
        {
          provide: SpeakingAttemptsService,
          useFactory: (
            scoring: SpeechScoringService,
            idempotency: ScoringIdempotencyService,
            budget: GuestAttemptBudgetService,
            foundations: FoundationsService,
          ) => new SpeakingAttemptsService(scoring, idempotency, budget, foundations),
          inject: [
            SpeechScoringService,
            ScoringIdempotencyService,
            GuestAttemptBudgetService,
            FoundationsService,
          ],
        },
        { provide: FoundationsService, useValue: foundationsService },
        { provide: ToneGateGuestIdentityService, useValue: guestIdentity },
        { provide: JwtService, useValue: { verifyAccessToken } },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    return { app, rows, repository };
  }

  function multipart(
    app: INestApplication,
    fields: Record<string, string | undefined> = {},
    options: {
      attachAudio?: boolean;
      idempotencyKey?: string | null;
      cookie?: string;
      authorization?: string;
    } = {},
  ) {
    let req = request(app.getHttpServer()).post(ROUTE_PATTERNS.speakingAttempts);
    const key = options.idempotencyKey === undefined ? "take-1" : options.idempotencyKey;
    if (key !== null) req = req.set("Idempotency-Key", key);
    if (options.cookie !== undefined) req = req.set("Cookie", options.cookie);
    if (options.authorization !== undefined) req = req.set("Authorization", options.authorization);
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

  function setCookies(res: request.Response): string[] {
    const raw = (res.headers as Record<string, unknown>)["set-cookie"];
    if (raw === undefined) return [];
    return Array.isArray(raw) ? raw.map(String) : [String(raw)];
  }

  function guestCookiePair(res: request.Response): string | undefined {
    const cookie = setCookies(res).find((candidate) =>
      candidate.startsWith(`${TONE_GATE_GUEST_COOKIE}=`),
    );
    if (cookie === undefined) return undefined;
    return cookie.split(";")[0];
  }

  function hasGuestCookie(res: request.Response): boolean {
    return setCookies(res).some((cookie) => cookie.startsWith(`${TONE_GATE_GUEST_COOKIE}=`));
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
        quotaState: "Guest read-aloud tries left today: 2 of 3",
      });
      expect(hasGuestCookie(res)).toBe(true);
      expect(fixture.score).toHaveBeenCalledTimes(1);
      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(rows.size).toBe(1);
      const input = fixture.calls[0];
      expect(input).toMatchObject({
        mode: "read-aloud",
        drillId: "pair-1",
        pinyin: "ní hǎo",
        tonePattern: "3+3",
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
      const cookie = guestCookiePair(first);
      expect(cookie).toBeDefined();
      const second = await multipart(app, {}, { idempotencyKey: "take-replay", cookie });

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
      // No second scoring call and no second quota charge: the guest attempt
      // counter derives from the stored scored rows only.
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
      expect(res.body).toEqual({
        status: "in_progress",
        verdict: VERDICT,
        quotaState: "Guest shadowing tries left today: 2 of 3",
      });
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

  it("rejects an unknown prompt id with 400 VALIDATION_ERROR before any scoring call", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows, repository } = await boot({ scorer: fixture.scorer });
    try {
      const res = await multipart(app, { drillId: "missing-prompt" });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the take");
      expect(fixture.score).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
      expect(rows.size).toBe(0);
    } finally {
      await app.close();
    }
  });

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

  it("issues the toneGateGuest cookie for a new guest and reuses the same ownerKey on later takes", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows } = await boot({ scorer: fixture.scorer });
    try {
      const first = await multipart(app, {}, { idempotencyKey: "guest-id-1" });
      expect(first.status).toBe(200);
      const cookieHeader = setCookies(first).find((candidate) =>
        candidate.startsWith(`${TONE_GATE_GUEST_COOKIE}=`),
      );
      expect(cookieHeader).toBeDefined();
      expect(cookieHeader).toContain("HttpOnly");
      expect(cookieHeader).toContain(`Max-Age=${TONE_GATE_GUEST_TTL_SECONDS}`);
      const pair = guestCookiePair(first);
      expect(pair).toBeDefined();
      const token = pair!.slice(`${TONE_GATE_GUEST_COOKIE}=`.length);
      const guestId = guestIdentity.verifyToken(token).guestId;

      const second = await multipart(
        app,
        { drillId: "pair-2" },
        { idempotencyKey: "guest-id-2", cookie: pair },
      );

      expect(second.status).toBe(200);
      expect(hasGuestCookie(second)).toBe(false);
      expect([...rows.values()].map((row) => row.ownerKey)).toEqual([
        `guest:${guestId}`,
        `guest:${guestId}`,
      ]);
    } finally {
      await app.close();
    }
  });

  it("guest exhausted 3 read-aloud tries: 4th returns 200 self_check with 0 scoring calls; shadowing still scores", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows } = await boot({ scorer: fixture.scorer });
    try {
      const first = await multipart(app, { format: "read-aloud" }, { idempotencyKey: "ra-1" });
      const cookie = guestCookiePair(first);
      expect(cookie).toBeDefined();
      for (const key of ["ra-2", "ra-3"]) {
        const res = await multipart(app, { format: "read-aloud" }, { idempotencyKey: key, cookie });
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("in_progress");
      }
      expect(fixture.score).toHaveBeenCalledTimes(3);

      const fourth = await multipart(
        app,
        { format: "read-aloud" },
        { idempotencyKey: "ra-4", cookie },
      );

      expect(fourth.status).toBe(200);
      expect(fourth.body).toEqual({
        status: "self_check",
        nextStep: SPEAKING_SELF_CHECK_NEXT_STEP,
        verdict: null,
        quotaState: "Guest read-aloud tries left today: 0 of 3",
      });
      expect(fixture.score).toHaveBeenCalledTimes(3);
      expect(rows.get("ra-4")).toMatchObject({ status: "self_check", verdict: null });

      const shadowing = await multipart(
        app,
        { format: "shadowing" },
        { idempotencyKey: "sh-1", cookie },
      );
      expect(shadowing.status).toBe(200);
      expect(shadowing.body.status).toBe("in_progress");
      expect(shadowing.body.quotaState).toBe("Guest shadowing tries left today: 2 of 3");
      expect(fixture.score).toHaveBeenCalledTimes(4);
    } finally {
      await app.close();
    }
  });

  it("registered learners are not guest-capped and get no toneGateGuest cookie", async () => {
    const fixture = createFixtureToneScorer();
    const { app, rows } = await boot({ scorer: fixture.scorer, registeredUserId: "user-42" });
    try {
      for (let i = 1; i <= 5; i += 1) {
        const res = await multipart(
          app,
          { format: "shadowing" },
          { idempotencyKey: `reg-${i}`, authorization: "Bearer valid-token" },
        );
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("in_progress");
        expect(res.body.quotaState).toBeUndefined();
        expect(hasGuestCookie(res)).toBe(false);
      }
      expect(fixture.score).toHaveBeenCalledTimes(5);
      expect(
        [...rows.values()].every((row) => row.ownerKey === "user:user-42" && !row.isGuest),
      ).toBe(true);
    } finally {
      await app.close();
    }
  });
});
