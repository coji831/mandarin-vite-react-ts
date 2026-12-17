/**
 * @file apps/backend/src/modules/tone-gate/nest/__tests__/tone-gate-attempts-nest.controller.test.ts
 * @description Hermetic HTTP tests for `POST /v1/tone-gate/attempts` (Epic 31 /
 * Story 31-4): multipart validation before any scoring call, the pass write
 * for registered learners, guest token issuance-on-pass (and never otherwise),
 * retry guidance, 503/504 without any pass or cookie, and idempotency replay.
 */
import { describe, it, expect, vi } from "vitest";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ERROR_MESSAGES, ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { ToneGateAttemptResponse, ToneScoreVerdict } from "@mandarin/shared-types";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { ToneGateTokenService } from "../../../../shared/infrastructure/security/ToneGateTokenService.js";
import {
  TONE_GATE_GUEST_COOKIE,
  TONE_GATE_GUEST_TTL_SECONDS,
  ToneGateGuestIdentityService,
} from "../../../../shared/infrastructure/security/ToneGateGuestIdentityService.js";
import { TONE_SCORER } from "../../../speech-scoring/constants.js";
import { ScoringAttemptRepository } from "../../../speech-scoring/repositories/ScoringAttemptRepository.js";
import {
  GATE_SELF_CHECK_NEXT_STEP,
  GuestAttemptBudgetService,
} from "../../../speech-scoring/services/GuestAttemptBudgetService.js";
import { ScoringIdempotencyService } from "../../../speech-scoring/services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../../../speech-scoring/services/SpeechScoringService.js";
import {
  ScorerUnavailableError,
  ScoringLatencyExceededError,
} from "../../../speech-scoring/services/scorer-errors.js";
import type {
  StoredScoringAttempt,
  ToneScorer,
  ToneScoringInput,
} from "../../../speech-scoring/types/index.js";
import { ToneGateRepository } from "../../repositories/ToneGateRepository.js";
import { ToneGateOrchestrator } from "../../services/ToneGateOrchestrator.js";
import { ActivityService } from "../../../activity/index.js";
import { ToneGateAttemptsNestController } from "../tone-gate-attempts-nest.controller.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

const DRILL_COUNT = 20;
const DRILL_IDS = Array.from(
  { length: DRILL_COUNT },
  (_, index) => `gate-${String(index + 1).padStart(2, "0")}`,
);

const PASS_VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "pass", label: "má" },
  ],
  summary: "Both syllables matched.",
};

const FAIL_VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "fail", label: "má" },
  ],
  summary: "Second syllable missed.",
};

function makeDrills() {
  return DRILL_IDS.map((id, index) => ({
    id,
    chinese: `妈${index}`,
    firstPinyin: "mā",
    secondPinyin: "má",
    firstTone: 1,
    secondTone: 2,
    tonePattern: "1+2",
    audioRef: `audio/tone-gate/${id}.mp3`,
    content_hash: null,
    createdAt: new Date("2026-12-17T00:00:00.000Z"),
    updatedAt: new Date("2026-12-17T00:00:00.000Z"),
  }));
}

const VALID_BODY = {
  drillId: "gate-01",
  drillIndex: "0",
  totalDrills: String(DRILL_COUNT),
  durationMs: "900",
  f0: JSON.stringify([
    { tMs: 0, hz: 200 },
    { tMs: 200, hz: null },
  ]),
};

type StoredRow = StoredScoringAttempt & { createdAt?: Date };

const guestIdentity = new ToneGateGuestIdentityService(new JwtService());

function makeAttemptRepository() {
  const rows: StoredRow[] = [];
  const repository = {
    rows,
    findByIdempotencyKey: vi.fn(
      async (key: string) => rows.find((row) => row.idempotencyKey === key) ?? null,
    ),
    save: vi.fn(async (attempt: StoredScoringAttempt) => {
      if (rows.some((row) => row.idempotencyKey === attempt.idempotencyKey)) {
        throw Object.assign(new Error("unique constraint"), { code: "P2002" });
      }
      rows.push({ ...attempt, createdAt: new Date() });
      return attempt;
    }),
    findLatestGateAttemptNumber: vi.fn(async (ownerKey: string) => {
      let latest: number | null = null;
      for (const row of rows) {
        if (row.ownerKey !== ownerKey || row.mode !== "gate" || row.status === "self_check") {
          continue;
        }
        if (latest === null || row.attemptNumber > latest) latest = row.attemptNumber;
      }
      return latest;
    }),
    findGateAttemptRows: vi.fn(async (ownerKey: string, attemptNumber: number) =>
      rows.filter(
        (row) =>
          row.ownerKey === ownerKey &&
          row.mode === "gate" &&
          row.attemptNumber === attemptNumber &&
          row.status !== "self_check",
      ),
    ),
    findGateAttemptRowForDrill: vi.fn(
      async (ownerKey: string, attemptNumber: number, drillId: string) =>
        rows.find(
          (row) =>
            row.ownerKey === ownerKey &&
            row.mode === "gate" &&
            row.attemptNumber === attemptNumber &&
            row.drillId === drillId &&
            row.status !== "self_check",
        ) ?? null,
    ),
    findScoredGateAttemptNumbersSince: vi.fn(async (ownerKey: string, since: Date) => {
      const numbers = new Set<number>();
      for (const row of rows) {
        if (row.ownerKey !== ownerKey || row.mode !== "gate" || row.status === "self_check") {
          continue;
        }
        if ((row.createdAt ?? new Date(0)) < since) continue;
        numbers.add(row.attemptNumber);
      }
      return [...numbers];
    }),
    countScoredAttemptsSince: vi.fn(
      async (ownerKey: string, mode: string, since: Date) =>
        rows.filter(
          (row) =>
            row.ownerKey === ownerKey &&
            row.mode === mode &&
            row.status !== "self_check" &&
            (row.createdAt ?? new Date(0)) >= since,
        ).length,
    ),
  };
  return repository;
}

function seedPreviousDrills(
  repository: ReturnType<typeof makeAttemptRepository>,
  ownerKey: string,
  isGuest: boolean,
  verdictForIndex: (index: number) => ToneScoreVerdict,
  count = DRILL_COUNT - 1,
): void {
  for (let index = 0; index < count; index += 1) {
    repository.rows.push({
      idempotencyKey: `seed-${ownerKey}-${index}`,
      ownerKey,
      isGuest,
      mode: "gate",
      drillId: DRILL_IDS[index],
      drillIndex: index,
      totalDrills: DRILL_COUNT,
      attemptNumber: 1,
      status: "in_progress",
      verdict: verdictForIndex(index),
      failingPairs: [],
      nextStep: null,
      quotaState: null,
      createdAt: new Date(),
    });
  }
}

function pushSeedRow(
  repository: ReturnType<typeof makeAttemptRepository>,
  ownerKey: string,
  attemptNumber: number,
  drillIndex: number,
  status: StoredScoringAttempt["status"] = "in_progress",
  verdict: ToneScoreVerdict = PASS_VERDICT,
): void {
  repository.rows.push({
    idempotencyKey: `seed-${ownerKey}-a${attemptNumber}-d${drillIndex}`,
    ownerKey,
    isGuest: true,
    mode: "gate",
    drillId: DRILL_IDS[drillIndex] ?? "gate-01",
    drillIndex,
    totalDrills: DRILL_COUNT,
    attemptNumber,
    status,
    verdict,
    failingPairs: [],
    nextStep: null,
    quotaState: null,
    createdAt: new Date(),
  });
}

interface BootOptions {
  scoreImpl?: (input: ToneScoringInput) => Promise<ToneScoreVerdict> | ToneScoreVerdict;
  registeredUserId?: string;
  signToken?: () => string;
}

async function boot(options: BootOptions = {}) {
  const score = vi.fn(async (input: ToneScoringInput) =>
    options.scoreImpl ? options.scoreImpl(input) : PASS_VERDICT,
  );
  const scorer: ToneScorer = { score };
  const drills = makeDrills();
  const toneGateRepository = {
    findAllDrills: vi.fn(async () => drills),
    markToneGatePassed: vi.fn(async () => undefined),
  };
  const attemptRepository = makeAttemptRepository();
  const guestAttemptBudget = new GuestAttemptBudgetService(
    attemptRepository as unknown as ScoringAttemptRepository,
  );
  const tokenService = {
    signToken: vi.fn(options.signToken ?? (() => "signed-gate-token")),
  };
  const jwt = {
    verifyAccessToken: vi.fn(() => ({ userId: options.registeredUserId ?? "user-42" })),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [ToneGateAttemptsNestController],
    providers: [
      { provide: TONE_SCORER, useValue: scorer },
      {
        provide: SpeechScoringService,
        useFactory: (injected: ToneScorer) => new SpeechScoringService(injected),
        inject: [TONE_SCORER],
      },
      { provide: ScoringAttemptRepository, useValue: attemptRepository },
      {
        provide: ScoringIdempotencyService,
        useFactory: (repository: ScoringAttemptRepository) =>
          new ScoringIdempotencyService(repository),
        inject: [ScoringAttemptRepository],
      },
      {
        provide: GuestAttemptBudgetService,
        useFactory: (repository: ScoringAttemptRepository) =>
          new GuestAttemptBudgetService(repository),
        inject: [ScoringAttemptRepository],
      },
      { provide: ToneGateRepository, useValue: toneGateRepository },
      {
        provide: ToneGateOrchestrator,
        useFactory: (
          gateRepository: ToneGateRepository,
          scoring: SpeechScoringService,
          idempotency: ScoringIdempotencyService,
          attempts: ScoringAttemptRepository,
          budget: GuestAttemptBudgetService,
          activityService: ActivityService,
        ) =>
          new ToneGateOrchestrator(
            gateRepository,
            scoring,
            idempotency,
            attempts,
            budget,
            activityService,
          ),
        inject: [
          ToneGateRepository,
          SpeechScoringService,
          ScoringIdempotencyService,
          ScoringAttemptRepository,
          GuestAttemptBudgetService,
          ActivityService,
        ],
      },
      { provide: ActivityService, useValue: { record: vi.fn() } },
      { provide: ToneGateTokenService, useValue: tokenService },
      { provide: ToneGateGuestIdentityService, useValue: guestIdentity },
      { provide: JwtService, useValue: jwt },
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  app.useGlobalFilters(new AppExceptionFilter());
  await app.init();
  return {
    app,
    score,
    attemptRepository,
    toneGateRepository,
    tokenService,
    guestAttemptBudget,
    jwt,
  };
}

function multipart(
  app: INestApplication,
  fields: Record<string, string | undefined> = {},
  options: {
    attachAudio?: boolean;
    idempotencyKey?: string | null;
    authorization?: string;
    cookie?: string;
  } = {},
) {
  let req = request(app.getHttpServer()).post(ROUTE_PATTERNS.toneGateAttempts);
  const key = options.idempotencyKey === undefined ? "gate-key-1" : options.idempotencyKey;
  if (key !== null) req = req.set("Idempotency-Key", key);
  if (options.authorization !== undefined) req = req.set("Authorization", options.authorization);
  if (options.cookie !== undefined) req = req.set("Cookie", options.cookie);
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

function hasToneGateCookie(res: request.Response): boolean {
  return setCookies(res).some((cookie) => cookie.startsWith("toneGateToken="));
}

function hasGuestCookie(res: request.Response): boolean {
  return setCookies(res).some((cookie) => cookie.startsWith(`${TONE_GATE_GUEST_COOKIE}=`));
}

function guestCookiePair(res: request.Response): string | undefined {
  const cookie = setCookies(res).find((candidate) =>
    candidate.startsWith(`${TONE_GATE_GUEST_COOKIE}=`),
  );
  if (cookie === undefined) return undefined;
  const pair = cookie.split(";")[0];
  return pair;
}

function cookieForGuest(guestId: string): string {
  return `${TONE_GATE_GUEST_COOKIE}=${guestIdentity.signToken(guestId)}`;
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

describe("POST /v1/tone-gate/attempts HTTP contract (hermetic)", () => {
  it("declares the route pattern used by the controller", () => {
    expect(ROUTE_PATTERNS.toneGateAttempts).toBe("/v1/tone-gate/attempts");
  });

  it("scores a valid multipart drill and returns 200 { status: in_progress, verdict, quotaState }", async () => {
    const { app, score, attemptRepository, toneGateRepository, tokenService } = await boot();
    try {
      const res = await multipart(app);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "in_progress",
        verdict: PASS_VERDICT,
        quotaState: "Guest gate attempts left today: 2 of 3",
      });
      expect(score).toHaveBeenCalledTimes(1);
      expect(score).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: "gate",
          drillId: "gate-01",
          pinyin: "mā má",
          tonePattern: "1+2",
        }),
      );
      expect(attemptRepository.rows).toHaveLength(1);
      expect(attemptRepository.rows[0]?.ownerKey).toMatch(/^guest:/);
      expect(attemptRepository.rows[0]?.ownerKey).not.toBe("guest");
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
      expect(hasGuestCookie(res)).toBe(true);
    } finally {
      await app.close();
    }
  });

  it("rejects a missing Idempotency-Key with 400 VALIDATION_ERROR before any scoring call", async () => {
    const { app, score, attemptRepository } = await boot();
    try {
      const res = await multipart(app, {}, { idempotencyKey: null });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the gate attempt");
      expect(score).not.toHaveBeenCalled();
      expect(attemptRepository.rows).toHaveLength(0);
    } finally {
      await app.close();
    }
  });

  it("rejects a totalDrills that does not match the drill set with 400 before any scoring call", async () => {
    const { app, score } = await boot();
    try {
      const res = await multipart(app, { totalDrills: "19" });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the gate attempt");
      expect(score).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("rejects a drillId that does not match the drill at drillIndex with 400 before any scoring call", async () => {
    const { app, score } = await boot();
    try {
      const res = await multipart(app, { drillId: "gate-02", drillIndex: "0" });

      expectErrorEnvelope(res, 400, "VALIDATION_ERROR", "Failed to score the gate attempt");
      expect(score).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("passes a registered learner's last drill: writes the pass and sets no guest cookie", async () => {
    const { app, score, attemptRepository, toneGateRepository, tokenService } = await boot({
      registeredUserId: "user-42",
    });
    try {
      seedPreviousDrills(attemptRepository, "user:user-42", false, () => PASS_VERDICT);
      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "last-registered", authorization: "Bearer valid-token" },
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: "passed", verdict: PASS_VERDICT });
      expect(score).toHaveBeenCalledTimes(1);
      expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledTimes(1);
      expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledWith(
        "user-42",
        expect.any(Date),
      );
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
      expect(hasGuestCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("issues the toneGateToken cookie on a guest pass", async () => {
    const { app, attemptRepository, toneGateRepository, tokenService } = await boot();
    try {
      const ownerKey = "guest:guest-pass-1";
      seedPreviousDrills(attemptRepository, ownerKey, true, () => PASS_VERDICT);
      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "last-guest", cookie: cookieForGuest("guest-pass-1") },
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "passed",
        verdict: PASS_VERDICT,
        quotaState: "Guest gate attempts left today: 2 of 3",
      });
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).toHaveBeenCalledTimes(1);
      const cookies = setCookies(res).filter((cookie) => cookie.startsWith("toneGateToken="));
      expect(cookies).toHaveLength(1);
      expect(cookies[0]).toContain("toneGateToken=signed-gate-token");
      expect(cookies[0]).toContain("HttpOnly");
      expect(hasGuestCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("does not set the toneGateToken cookie on a guest in_progress response", async () => {
    const { app, tokenService } = await boot();
    try {
      const res = await multipart(app);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "in_progress",
        verdict: PASS_VERDICT,
        quotaState: "Guest gate attempts left today: 2 of 3",
      });
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("returns retry with failing-pair guidance below threshold and sets no guest token cookie", async () => {
    const { app, attemptRepository, toneGateRepository, tokenService } = await boot({
      scoreImpl: () => FAIL_VERDICT,
    });
    try {
      // 15 correct pairs (indices 0-14) and 4 failing seeded rows + the failing last drill.
      const ownerKey = "guest:guest-retry";
      seedPreviousDrills(attemptRepository, ownerKey, true, (index) =>
        index < 15 ? PASS_VERDICT : FAIL_VERDICT,
      );
      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "last-guest-retry", cookie: cookieForGuest("guest-retry") },
      );

      expect(res.status).toBe(200);
      const body = res.body as ToneGateAttemptResponse;
      expect(body.status).toBe("retry");
      if (body.status === "retry") {
        expect(body.verdict).toEqual(FAIL_VERDICT);
        expect(body.failingPairs).toEqual(
          DRILL_IDS.slice(15).map((id, offset) => ({
            id,
            pairText: `妈${15 + offset}`,
            tonePattern: "1+2",
          })),
        );
        expect(body.quotaState).toBe("Guest gate attempts left today: 2 of 3");
      }
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("returns 503 SCORER_UNAVAILABLE with no pass write and no cookie", async () => {
    const { app, attemptRepository, toneGateRepository, tokenService } = await boot({
      scoreImpl: () => {
        throw new ScorerUnavailableError();
      },
    });
    try {
      seedPreviousDrills(attemptRepository, "guest", true, () => PASS_VERDICT);
      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "last-503" },
      );

      expectErrorEnvelope(res, 503, "SCORER_UNAVAILABLE", ERROR_MESSAGES.SCORER_UNAVAILABLE);
      expect(res.body.status).toBeUndefined();
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("returns 504 SPEECH_API_LATENCY_EXCEEDED with no pass write and no cookie", async () => {
    const { app, attemptRepository, toneGateRepository, tokenService } = await boot({
      scoreImpl: () => {
        throw new ScoringLatencyExceededError(1500);
      },
    });
    try {
      seedPreviousDrills(attemptRepository, "guest", true, () => PASS_VERDICT);
      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "last-504" },
      );

      expectErrorEnvelope(
        res,
        504,
        "SPEECH_API_LATENCY_EXCEEDED",
        ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
      );
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
    } finally {
      await app.close();
    }
  });

  it("replays the same Idempotency-Key on the last drill: stored response, one scorer call, one pass write", async () => {
    const { app, score, attemptRepository, toneGateRepository } = await boot();
    try {
      seedPreviousDrills(attemptRepository, "user:user-42", false, () => PASS_VERDICT);
      const options = {
        idempotencyKey: "last-replay",
        authorization: "Bearer valid-token",
      };
      const first = await multipart(app, { drillId: "gate-20", drillIndex: "19" }, options);
      const second = await multipart(app, { drillId: "gate-20", drillIndex: "19" }, options);

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
      expect(score).toHaveBeenCalledTimes(1);
      expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledTimes(1);
    } finally {
      await app.close();
    }
  });

  it("issues the toneGateGuest cookie for a new guest and reuses it on the next POST", async () => {
    const { app, attemptRepository } = await boot();
    try {
      const first = await multipart(app, {}, { idempotencyKey: "guest-identity-1" });

      expect(first.status).toBe(200);
      const cookie = setCookies(first).find((candidate) =>
        candidate.startsWith(`${TONE_GATE_GUEST_COOKIE}=`),
      );
      expect(cookie).toBeDefined();
      expect(cookie).toContain("HttpOnly");
      expect(cookie).toContain("Path=/");
      expect(cookie).toContain(`Max-Age=${TONE_GATE_GUEST_TTL_SECONDS}`);
      expect(hasToneGateCookie(first)).toBe(false);
      const pair = guestCookiePair(first);
      expect(pair).toBeDefined();
      const token = pair!.slice(`${TONE_GATE_GUEST_COOKIE}=`.length);
      const guestId = guestIdentity.verifyToken(token).guestId;
      expect(guestId).toBeTruthy();

      const second = await multipart(
        app,
        { drillId: "gate-02", drillIndex: "1" },
        { idempotencyKey: "guest-identity-2", cookie: pair },
      );

      expect(second.status).toBe(200);
      expect(hasGuestCookie(second)).toBe(false);
      expect(attemptRepository.rows).toHaveLength(2);
      expect(attemptRepository.rows[0]?.ownerKey).toBe(`guest:${guestId}`);
      expect(attemptRepository.rows[1]?.ownerKey).toBe(`guest:${guestId}`);
      expect(attemptRepository.rows[0]?.ownerKey).not.toBe("guest");
    } finally {
      await app.close();
    }
  });

  it("4th guest gate attempt in the UTC day returns 200 self_check with 0 scoring calls, no token and no pass write", async () => {
    const { app, score, attemptRepository, toneGateRepository, tokenService } = await boot();
    try {
      const guestId = "guest-fourth";
      const ownerKey = `guest:${guestId}`;
      for (let attemptNumber = 1; attemptNumber <= 3; attemptNumber += 1) {
        for (let drillIndex = 0; drillIndex < DRILL_COUNT; drillIndex += 1) {
          pushSeedRow(
            attemptRepository,
            ownerKey,
            attemptNumber,
            drillIndex,
            drillIndex === DRILL_COUNT - 1 ? "passed" : "in_progress",
          );
        }
      }

      const res = await multipart(
        app,
        {},
        { idempotencyKey: "guest-fourth-key", cookie: cookieForGuest(guestId) },
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "self_check",
        nextStep: GATE_SELF_CHECK_NEXT_STEP,
        verdict: null,
        quotaState: "Guest gate attempts left today: 0 of 3",
      });
      expect(score).not.toHaveBeenCalled();
      expect(tokenService.signToken).not.toHaveBeenCalled();
      expect(hasToneGateCookie(res)).toBe(false);
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(attemptRepository.rows.at(-1)).toMatchObject({
        status: "self_check",
        verdict: null,
        failingPairs: [],
        nextStep: GATE_SELF_CHECK_NEXT_STEP,
        quotaState: "Guest gate attempts left today: 0 of 3",
      });
    } finally {
      await app.close();
    }
  });

  it("a guest pass on the third attempt still sets toneGateToken", async () => {
    const { app, score, attemptRepository, toneGateRepository, tokenService } = await boot();
    try {
      const guestId = "guest-third-pass";
      const ownerKey = `guest:${guestId}`;
      pushSeedRow(attemptRepository, ownerKey, 1, 0, "passed");
      pushSeedRow(attemptRepository, ownerKey, 2, 0, "passed");
      for (let drillIndex = 0; drillIndex < DRILL_COUNT - 1; drillIndex += 1) {
        pushSeedRow(attemptRepository, ownerKey, 3, drillIndex, "in_progress");
      }

      const res = await multipart(
        app,
        { drillId: "gate-20", drillIndex: "19" },
        { idempotencyKey: "guest-third-pass-key", cookie: cookieForGuest(guestId) },
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        status: "passed",
        verdict: PASS_VERDICT,
        quotaState: "Guest gate attempts left today: 0 of 3",
      });
      expect(score).toHaveBeenCalledTimes(1);
      expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
      expect(tokenService.signToken).toHaveBeenCalledTimes(1);
      expect(hasToneGateCookie(res)).toBe(true);
    } finally {
      await app.close();
    }
  });
});
