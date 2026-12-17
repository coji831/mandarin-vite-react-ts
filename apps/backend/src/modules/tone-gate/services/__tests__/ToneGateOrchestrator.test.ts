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
import { ScorerUnavailableError } from "../../../speech-scoring/services/scorer-errors.js";
import type { ScoringAttemptRepository } from "../../../speech-scoring/repositories/ScoringAttemptRepository.js";
import { ScoringAttemptRepository as ScoringAttemptRepositoryClass } from "../../../speech-scoring/repositories/ScoringAttemptRepository.js";
import type { StoredScoringAttempt, ToneScorer } from "../../../speech-scoring/types/index.js";
import type { ToneGateRepository } from "../../repositories/ToneGateRepository.js";
import { ToneGateOrchestrator } from "../ToneGateOrchestrator.js";
import { ToneGateAttemptValidationError } from "../tone-gate-attempt-errors.js";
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

function makeAttemptRepository() {
  const rows: StoredScoringAttempt[] = [];
  const repository = {
    rows,
    findByIdempotencyKey: vi.fn(
      async (key: string) => rows.find((row) => row.idempotencyKey === key) ?? null,
    ),
    save: vi.fn(async (attempt: StoredScoringAttempt) => {
      if (rows.some((row) => row.idempotencyKey === attempt.idempotencyKey)) {
        throw Object.assign(new Error("unique constraint"), { code: "P2002" });
      }
      rows.push(attempt);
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
  };
  return repository;
}

function harness(failingIndexes: readonly number[] = []) {
  const drills = makeDrills();
  const failingIds = new Set(failingIndexes.map((index) => drills[index]?.id));
  const score = vi.fn(async (input: { drillId: string }) =>
    failingIds.has(input.drillId) ? FAIL_VERDICT : PASS_VERDICT,
  );
  const scorer: ToneScorer = { score };
  const toneGateRepository = {
    findAllDrills: vi.fn(async () => drills),
    markToneGatePassed: vi.fn(async () => undefined),
  };
  const attemptRepository = makeAttemptRepository();
  const idempotency = new ScoringIdempotencyService(
    attemptRepository as unknown as ScoringAttemptRepository,
  );
  const orchestrator = new ToneGateOrchestrator(
    toneGateRepository as unknown as ToneGateRepository,
    new SpeechScoringService(scorer),
    idempotency,
    attemptRepository as unknown as ScoringAttemptRepository,
  );
  return { drills, score, toneGateRepository, attemptRepository, orchestrator };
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
    const { orchestrator, toneGateRepository } = harness([0, 1, 2, 3]);

    const responses = await runAttempt(orchestrator, DRILL_COUNT);

    for (const response of responses.slice(0, -1)) {
      expect(response.status).toBe("in_progress");
    }
    expect(responses.at(-1)).toEqual({ status: "passed", verdict: PASS_VERDICT });
    expect(GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS).toBe(16);
    expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledTimes(1);
    expect(toneGateRepository.markToneGatePassed).toHaveBeenCalledWith("user-1", expect.any(Date));
  });

  it("does not write the registered pass for a guest, even on a pass", async () => {
    const { orchestrator, toneGateRepository } = harness();

    const responses = await runAttempt(orchestrator, DRILL_COUNT, (index) => ({
      ownerKey: "guest",
      isGuest: true,
      userId: null,
      idempotencyKey: `guest-key-${index}`,
    }));

    expect(responses.at(-1)).toEqual({ status: "passed", verdict: PASS_VERDICT });
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
  });

  it("returns retry with guidance naming every failing pair when only 15 pairs are correct", async () => {
    const { orchestrator, toneGateRepository, drills } = harness([15, 16, 17, 18, 19]);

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
    expect(toneGateRepository.markToneGatePassed).not.toHaveBeenCalled();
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
});

describe("ScoringAttemptRepository gate attempt reads (Story 31-4)", () => {
  it("exposes the gate attempt helpers on the repository class", () => {
    expect(typeof ScoringAttemptRepositoryClass.prototype.findLatestGateAttemptNumber).toBe(
      "function",
    );
    expect(typeof ScoringAttemptRepositoryClass.prototype.findGateAttemptRows).toBe("function");
  });
});
