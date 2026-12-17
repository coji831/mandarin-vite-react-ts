/**
 * @file apps/backend/src/modules/tone-gate/services/__tests__/ToneGateOrchestrator.test.ts
 * @description Unit tests for `ToneGateOrchestrator` (Epic 31 / Story 31-4):
 * the 20-drill aggregation, threshold from `GATE_THRESHOLDS`, pass write
 * (registered only), retry guidance naming every failing pair, attempt
 * roll-over, and the no-fallback scorer-error path.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ToneGateDrill } from "@prisma/client";
import type { ToneGateAttemptResponse, ToneScoreVerdict } from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../../config/gate-thresholds.js";
import { ScoringIdempotencyService } from "../../../speech-scoring/services/ScoringIdempotencyService.js";
import { SpeechScoringService } from "../../../speech-scoring/services/SpeechScoringService.js";
import {
  GATE_SELF_CHECK_NEXT_STEP,
  GuestAttemptBudgetService,
} from "../../../speech-scoring/services/GuestAttemptBudgetService.js";
import { ScorerUnavailableError } from "../../../speech-scoring/services/scorer-errors.js";
import type { ScoringAttemptRepository } from "../../../speech-scoring/repositories/ScoringAttemptRepository.js";
import { ScoringAttemptRepository as ScoringAttemptRepositoryClass } from "../../../speech-scoring/repositories/ScoringAttemptRepository.js";
import type { StoredScoringAttempt, ToneScorer } from "../../../speech-scoring/types/index.js";
import type { ToneGateRepository } from "../../repositories/ToneGateRepository.js";
import { ToneGateOrchestrator } from "../ToneGateOrchestrator.js";
import { ToneGateAttemptValidationError } from "../../../speech-scoring/services/scorer-errors.js";
import type { GateAttemptInput } from "../../types/index.js";

const DRILL_COUNT = 20;

function makeDrills(): ToneGateDrill[] {
  return Array.from({ length: DRILL_COUNT }, (_, index) => {
    const n = String(index + 1).padStart(2, "0");
    return {
      id: `gate-${n}`,
      chinese: `妈${index}`,
      firstPinyin: "mā",
      secondPinyin: "má",
      firstTone: 1,
      secondTone: 2,
      tonePattern: "1+2",
      audioRef: `audio/tone-gate/gate-${n}.mp3`,
      content_hash: null,
      createdAt: new Date("2026-12-17T00:00:00.000Z"),
      updatedAt: new Date("2026-12-17T00:00:00.000Z"),
    };
  });
}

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

function makeInput(index: number, overrides: Partial<GateAttemptInput> = {}): GateAttemptInput {
  const n = String(index + 1).padStart(2, "0");
  return {
    drillId: `gate-${n}`,
    drillIndex: index,
    totalDrills: DRILL_COUNT,
    durationMs: 900,
    f0: [
      { tMs: 0, hz: 200 },
      { tMs: 200, hz: null },
    ],
    audio: {
      buffer: Buffer.from("ephemeral-audio-bytes"),
      mimeType: "audio/webm",
      filename: "take.webm",
    },
    idempotencyKey: `key-${index}`,
    ownerKey: "user:user-1",
    isGuest: false,
    userId: "user-1",
    ...overrides,
  };
}

type StoredRow = StoredScoringAttempt & { createdAt?: Date };

function makeAttemptRepository(now: () => Date = () => new Date()) {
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
      rows.push({ ...attempt, createdAt: now() });
      return attempt;
    }),
    findLatestGateAttemptNumber: vi.fn(async (ownerKey: string) => {
      let latest: number | null = null;
      for (const row of rows) {
        if (row.ownerKey !== ownerKey || row.mode !== "gate" || row.status === "self_check")
          continue;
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
        if (row.ownerKey !== ownerKey || row.mode !== "gate" || row.status === "self_check")
          continue;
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

function harness(
  failingIndexes: readonly number[] = [],
  now: () => Date = () => new Date(),
  scoreDelayMs = 0,
) {
  const drills = makeDrills();
  const failingIds = new Set(failingIndexes.map((index) => drills[index]?.id));
  const score = vi.fn(async (input: { drillId: string }) => {
    if (scoreDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, scoreDelayMs));
    return failingIds.has(input.drillId) ? FAIL_VERDICT : PASS_VERDICT;
  });
  const scorer: ToneScorer = { score };
  const toneGateRepository = {
    findAllDrills: vi.fn(async () => drills),
    markToneGatePassed: vi.fn(async () => undefined),
  };
  const attemptRepository = makeAttemptRepository(now);
  const idempotency = new ScoringIdempotencyService(
    attemptRepository as unknown as ScoringAttemptRepository,
  );
  const guestAttemptBudget = new GuestAttemptBudgetService(
    attemptRepository as unknown as ScoringAttemptRepository,
    now,
  );
  const activityService = { record: vi.fn() };
  const orchestrator = new ToneGateOrchestrator(
    toneGateRepository as unknown as ToneGateRepository,
    new SpeechScoringService(scorer),
    idempotency,
    attemptRepository as unknown as ScoringAttemptRepository,
    guestAttemptBudget,
    activityService as never,
  );
  return {
    drills,
    score,
    toneGateRepository,
    attemptRepository,
    guestAttemptBudget,
    activityService,
    orchestrator,
  };
}

function guestOverrides(guestKey: string, attempt: number) {
  return (index: number): Partial<GateAttemptInput> => ({
    ownerKey: guestKey,
    isGuest: true,
    userId: null,
    idempotencyKey: `${guestKey}-a${attempt}-${index}`,
  });
}

async function runAttempt(
  orchestrator: ToneGateOrchestrator,
  count: number,
  overrides: (index: number) => Partial<GateAttemptInput> = () => ({}),
): Promise<ToneGateAttemptResponse[]> {
  const responses: ToneGateAttemptResponse[] = [];
  for (let index = 0; index < count; index += 1) {
    responses.push(await orchestrator.submitGateAttempt(makeInput(index, overrides(index))));
  }
  return responses;
}

describe("ToneGateOrchestrator", () => {
  let harnessRef: ReturnType<typeof harness>;

  beforeEach(() => {
    harnessRef = harness();
  });

  it("returns in_progress for a non-last drill and stores it under attempt 1", async () => {
    const { orchestrator, attemptRepository, score } = harnessRef;

    const response = await orchestrator.submitGateAttempt(makeInput(0));

    expect(response).toEqual({ status: "in_progress", verdict: PASS_VERDICT });
    expect(score).toHaveBeenCalledTimes(1);
    expect(attemptRepository.rows).toHaveLength(1);
    expect(attemptRepository.rows[0]).toMatchObject({
      idempotencyKey: "key-0",
      ownerKey: "user:user-1",
      isGuest: false,
      mode: "gate",
      drillId: "gate-01",
      drillIndex: 0,
      totalDrills: DRILL_COUNT,
      attemptNumber: 1,
      status: "in_progress",
      verdict: PASS_VERDICT,
      failingPairs: [],
      nextStep: null,
      quotaState: null,
    });
  });

  it("scores through the seam with the drill's pinyin and tone pattern", async () => {
    const { orchestrator, score } = harnessRef;

    await orchestrator.submitGateAttempt(makeInput(0));

    expect(score).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "gate",
        drillId: "gate-01",
        pinyin: "mā má",
        tonePattern: "1+2",
      }),
    );
  });

  it("passes a full 20-drill attempt with 16 correct verdicts and writes the registered pass once", async () => {
    // Fail drills 1-4 (indices 0-3): 16 correct with the last drill passing.
    const { orchestrator, toneGateRepository, activityService } = harness([0, 1, 2, 3]);

    const responses = await runAttempt(orchestrator, DRILL_COUNT);

    for (const response of responses.slice(0, -1)) {
      expect(response.status).toBe("in_progress");
    }
    expect(responses.at(-1)).toEqual({ status: "passed", verdict: PASS_VERDICT });
    expect(GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS).toBe(16);
    expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledTimes(1);
    expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledWith("user-1", expect.any(Date));

    // Epic 32 / Story 32-5: gate_passed recorded once, after the pass write.
    expect(activityService.record).toHaveBeenCalledTimes(1);
    expect(activityService.record).toHaveBeenCalledWith("user-1", {
      type: "gate_passed",
      payload: { attemptNumber: 1, correctPairs: 16, totalPairs: 20 },
    });
    expect(toneGateRepository.markToneGatePassed.mock.invocationCallOrder[0]).toBeLessThan(
      activityService.record.mock.invocationCallOrder[0],
    );
  });

  it("does not record gate_passed when the pass write fails", async () => {
    const { orchestrator, toneGateRepository, activityService } = harness();
    toneGateRepository.markToneGatePassed.mockRejectedValue(new Error("db down"));

    await expect(runAttempt(orchestrator, DRILL_COUNT)).rejects.toThrow("db down");

    expect(activityService.record).not.toHaveBeenCalled();
  });

  it("does not write the registered pass for a guest, even on a pass", async () => {
    const { orchestrator, toneGateRepository, activityService } = harness();

    const responses = await runAttempt(
      orchestrator,
      DRILL_COUNT,
      guestOverrides("guest:g-pass", 1),
    );

    expect(responses.at(-1)).toEqual({
      status: "passed",
      verdict: PASS_VERDICT,
      quotaState: "Guest gate attempts left today: 2 of 3",
    });
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
    // Guests never write activity rows.
    expect(activityService.record).not.toHaveBeenCalled();
  });

  it("scores guest attempts 1–3, then the 4th attempt returns self_check with 0 scoring calls and no pass write", async () => {
    const { orchestrator, score, toneGateRepository, attemptRepository } = harness();
    const guestKey = "guest:g-budget";

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const responses = await runAttempt(
        orchestrator,
        DRILL_COUNT,
        guestOverrides(guestKey, attempt),
      );
      expect(responses.every((response) => response.status !== "self_check")).toBe(true);
      expect(responses.every((response) => typeof response.quotaState === "string")).toBe(true);
      expect(responses.at(-1)).toEqual({
        status: "passed",
        verdict: PASS_VERDICT,
        quotaState:
          attempt === 1
            ? "Guest gate attempts left today: 2 of 3"
            : attempt === 2
              ? "Guest gate attempts left today: 1 of 3"
              : "Guest gate attempts left today: 0 of 3",
      });
    }
    expect(score).toHaveBeenCalledTimes(60);
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();

    const fourth = await orchestrator.submitGateAttempt(
      makeInput(0, guestOverrides(guestKey, 4)(0)),
    );

    expect(fourth).toEqual({
      status: "self_check",
      nextStep: GATE_SELF_CHECK_NEXT_STEP,
      verdict: null,
      quotaState: "Guest gate attempts left today: 0 of 3",
    });
    expect(score).toHaveBeenCalledTimes(60);
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
    expect(attemptRepository.rows.at(-1)).toMatchObject({
      status: "self_check",
      verdict: null,
      failingPairs: [],
      nextStep: GATE_SELF_CHECK_NEXT_STEP,
      quotaState: "Guest gate attempts left today: 0 of 3",
      attemptNumber: 4,
    });
  });

  it("resumes scored guest attempts after the UTC-day reset", async () => {
    let now = new Date("2026-12-17T23:59:00.000Z");
    const { orchestrator, score } = harness([], () => now);
    const guestKey = "guest:g-reset";

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await runAttempt(orchestrator, DRILL_COUNT, guestOverrides(guestKey, attempt));
    }
    const blocked = await orchestrator.submitGateAttempt(
      makeInput(0, guestOverrides(guestKey, 4)(0)),
    );
    expect(blocked.status).toBe("self_check");
    expect(score).toHaveBeenCalledTimes(60);

    now = new Date("2026-12-18T00:00:01.000Z");
    const resumed = await orchestrator.submitGateAttempt(
      makeInput(0, guestOverrides(guestKey, 5)(0)),
    );

    expect(resumed).toEqual({
      status: "in_progress",
      verdict: PASS_VERDICT,
      quotaState: "Guest gate attempts left today: 2 of 3",
    });
    expect(score).toHaveBeenCalledTimes(61);
  });

  it("returns retry with guidance naming every failing pair when only 15 pairs are correct", async () => {
    const { orchestrator, toneGateRepository, drills, guestAttemptBudget, activityService } =
      harness([15, 16, 17, 18, 19]);
    const gateBudgetSpy = vi.spyOn(guestAttemptBudget, "gateBudget");

    const responses = await runAttempt(orchestrator, DRILL_COUNT);

    expect(responses.at(-1)).toEqual({
      status: "retry",
      verdict: FAIL_VERDICT,
      failingPairs: drills.slice(15).map((drill) => ({
        id: drill.id,
        pairText: drill.chinese,
        tonePattern: drill.tonePattern,
      })),
    });
    expect(responses.every((response) => response.status !== "self_check")).toBe(true);
    expect(gateBudgetSpy).not.toHaveBeenCalled();
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
    expect(activityService.record).not.toHaveBeenCalled();
  });

  it("treats a verdict with an empty syllable list as not passing", async () => {
    const emptyVerdict: ToneScoreVerdict = { syllables: [], summary: "No syllables." };
    const drills = makeDrills();
    const emptyIds = new Set(drills.slice(0, 5).map((drill) => drill.id));
    const score = vi.fn(async (input: { drillId: string }) =>
      emptyIds.has(input.drillId) ? emptyVerdict : PASS_VERDICT,
    );
    const markToneGatePassed = vi.fn(async () => undefined);
    const attemptRepository = makeAttemptRepository();
    const orchestrator = new ToneGateOrchestrator(
      {
        findAllDrills: vi.fn(async () => drills),
        markToneGatePassed,
      } as unknown as ToneGateRepository,
      new SpeechScoringService({ score }),
      new ScoringIdempotencyService(attemptRepository as unknown as ScoringAttemptRepository),
      attemptRepository as unknown as ScoringAttemptRepository,
      new GuestAttemptBudgetService(attemptRepository as unknown as ScoringAttemptRepository),
      { record: vi.fn() } as never,
    );

    const responses: ToneGateAttemptResponse[] = [];
    for (let index = 0; index < DRILL_COUNT; index += 1) {
      responses.push(await orchestrator.submitGateAttempt(makeInput(index)));
    }

    const last = responses.at(-1);
    expect(last?.status).toBe("retry");
    if (last?.status === "retry") {
      expect(last.failingPairs.map((pair) => pair.id)).toEqual(
        drills.slice(0, 5).map((drill) => drill.id),
      );
    }
    expect(markToneGatePassed).not.toHaveBeenCalled();
  });

  it("propagates ScorerUnavailableError, stores nothing, and re-scores a later replay", async () => {
    const { toneGateRepository, attemptRepository } = harness();
    const score = vi
      .fn()
      .mockRejectedValueOnce(new ScorerUnavailableError())
      .mockResolvedValue(PASS_VERDICT);
    const retryOrchestrator = new ToneGateOrchestrator(
      toneGateRepository as unknown as ToneGateRepository,
      new SpeechScoringService({ score }),
      new ScoringIdempotencyService(attemptRepository as unknown as ScoringAttemptRepository),
      attemptRepository as unknown as ScoringAttemptRepository,
      new GuestAttemptBudgetService(attemptRepository as unknown as ScoringAttemptRepository),
      { record: vi.fn() } as never,
    );

    await expect(retryOrchestrator.submitGateAttempt(makeInput(0))).rejects.toBeInstanceOf(
      ScorerUnavailableError,
    );
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
    expect(attemptRepository.rows).toHaveLength(0);

    const response = await retryOrchestrator.submitGateAttempt(makeInput(0));

    expect(response).toEqual({ status: "in_progress", verdict: PASS_VERDICT });
    expect(score).toHaveBeenCalledTimes(2);
    expect(attemptRepository.rows).toHaveLength(1);
  });

  it("starts a new attempt number after the previous attempt's last drill", async () => {
    const { orchestrator, attemptRepository } = harness();

    await runAttempt(orchestrator, DRILL_COUNT);
    expect(attemptRepository.rows.at(-1)?.status).toBe("passed");

    const next = await orchestrator.submitGateAttempt(
      makeInput(0, { idempotencyKey: "next-attempt-key-0" }),
    );

    expect(next).toEqual({ status: "in_progress", verdict: PASS_VERDICT });
    expect(attemptRepository.rows.at(-1)).toMatchObject({
      idempotencyKey: "next-attempt-key-0",
      attemptNumber: 2,
      drillIndex: 0,
    });
  });

  it("rejects a drillIndex outside totalDrills or a totalDrills that does not match the drill set", async () => {
    const { orchestrator, score, attemptRepository } = harnessRef;

    await expect(
      orchestrator.submitGateAttempt(makeInput(0, { drillIndex: 20, idempotencyKey: "bad-index" })),
    ).rejects.toBeInstanceOf(ToneGateAttemptValidationError);
    await expect(
      orchestrator.submitGateAttempt(
        makeInput(0, { totalDrills: 19, idempotencyKey: "bad-total" }),
      ),
    ).rejects.toBeInstanceOf(ToneGateAttemptValidationError);
    await expect(
      orchestrator.submitGateAttempt(
        makeInput(0, { drillId: "gate-99", idempotencyKey: "bad-drill" }),
      ),
    ).rejects.toBeInstanceOf(ToneGateAttemptValidationError);

    expect(score).not.toHaveBeenCalled();
    expect(attemptRepository.rows).toHaveLength(0);
  });

  it("rejects a drillId that does not match the drill at drillIndex with ToneGateAttemptValidationError", async () => {
    const { orchestrator, score, attemptRepository } = harnessRef;

    await expect(
      orchestrator.submitGateAttempt(
        makeInput(0, { drillId: "gate-02", idempotencyKey: "mismatch-index-id" }),
      ),
    ).rejects.toBeInstanceOf(ToneGateAttemptValidationError);

    expect(score).not.toHaveBeenCalled();
    expect(attemptRepository.rows).toHaveLength(0);
  });

  it("same drill twice in one attempt with two keys: one scoring call, second returns the stored verdict without storing a copy", async () => {
    const { orchestrator, score, attemptRepository } = harnessRef;

    const first = await orchestrator.submitGateAttempt(makeInput(0));
    const saveCallsAfterFirst = attemptRepository.save.mock.calls.length;
    const second = await orchestrator.submitGateAttempt(
      makeInput(0, { idempotencyKey: "key-0-repeat" }),
    );

    expect(second).toEqual(first);
    expect(score).toHaveBeenCalledTimes(1);
    expect(attemptRepository.save.mock.calls.length).toBe(saveCallsAfterFirst);
    expect(attemptRepository.rows).toHaveLength(1);
    expect(attemptRepository.rows[0]).toMatchObject({
      idempotencyKey: "key-0",
      ownerKey: "user:user-1",
      isGuest: false,
      mode: "gate",
      drillId: "gate-01",
      drillIndex: 0,
      totalDrills: DRILL_COUNT,
      attemptNumber: 1,
      status: "in_progress",
      verdict: PASS_VERDICT,
      failingPairs: [],
      nextStep: null,
      quotaState: null,
    });
  });

  it("a guest repeating one drill with fresh keys stays within 20 scoring calls per attempt", async () => {
    const { orchestrator, score, attemptRepository } = harnessRef;
    const guestKey = "guest:g-repeat";
    const overrides = guestOverrides(guestKey, 1);

    for (let i = 0; i < 25; i += 1) {
      const response = await orchestrator.submitGateAttempt(
        makeInput(0, { ...overrides(0), idempotencyKey: `${guestKey}-repeat-${i}` }),
      );
      expect(response.status).toBe("in_progress");
    }

    expect(score).toHaveBeenCalledTimes(1);
    expect(attemptRepository.rows).toHaveLength(1);
    expect(attemptRepository.rows[0]).toMatchObject({
      attemptNumber: 1,
      drillId: "gate-01",
      idempotencyKey: `${guestKey}-repeat-0`,
    });
  });

  it("serialises concurrent submissions for the same owner+drill with distinct keys into one scoring call", async () => {
    const { orchestrator, score, attemptRepository } = harness([], () => new Date(), 10);
    const guestKey = "guest:g-parallel";
    const overrides = guestOverrides(guestKey, 1);

    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        orchestrator.submitGateAttempt(
          makeInput(0, { ...overrides(0), idempotencyKey: `${guestKey}-parallel-${i}` }),
        ),
      ),
    );

    expect(score).toHaveBeenCalledTimes(1);
    expect(attemptRepository.rows).toHaveLength(1);
    expect(attemptRepository.save).toHaveBeenCalledTimes(1);
    for (const response of responses) {
      expect(response).toEqual({
        status: "in_progress",
        verdict: PASS_VERDICT,
        quotaState: "Guest gate attempts left today: 2 of 3",
      });
    }
  });
});

describe("ScoringAttemptRepository gate attempt reads (Story 31-4)", () => {
  it("exposes the gate attempt helpers on the repository class", () => {
    expect(typeof ScoringAttemptRepositoryClass.prototype.findLatestGateAttemptNumber).toBe(
      "function",
    );
    expect(typeof ScoringAttemptRepositoryClass.prototype.findGateAttemptRows).toBe("function");
  });
});
