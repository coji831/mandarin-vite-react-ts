/**
 * @file apps/backend/src/modules/speech-scoring/services/__tests__/SpeakingAttemptsService.test.ts
 * @description Unit tests for `SpeakingAttemptsService` with idempotency
 * (Epic 31 / Story 31-3): first call scores + stores the result-only row,
 * replay returns the stored response without a second scoring call or a second
 * save (charge-once), no audio/f0 in the stored record, and a rejected score
 * is not stored.
 */
import { describe, it, expect, vi } from "vitest";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import type { StoredScoringAttempt, SubmitSpeakingAttemptInput } from "../../types/index.js";
import { ScoringIdempotencyService } from "../ScoringIdempotencyService.js";
import { SpeakingAttemptsService } from "../SpeakingAttemptsService.js";
import {
  GuestAttemptBudgetService,
  SPEAKING_SELF_CHECK_NEXT_STEP,
} from "../GuestAttemptBudgetService.js";
import type { SpeechScoringService } from "../SpeechScoringService.js";
import { ToneGateAttemptValidationError } from "../scorer-errors.js";
import type { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";
import type { FoundationsService } from "../../../foundations/services/FoundationsService.js";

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

const VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "pass", label: "má" },
  ],
  summary: "Both syllables matched.",
};

function makeInput(
  overrides: Partial<SubmitSpeakingAttemptInput> = {},
): SubmitSpeakingAttemptInput {
  return {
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
      buffer: Buffer.from("ephemeral-audio-bytes"),
      mimeType: "audio/webm",
      filename: "take.webm",
    },
    idempotencyKey: "take-1",
    ownerKey: "user:user-1",
    isGuest: false,
    ...overrides,
  };
}

function makeHarness(now: () => Date = () => new Date()) {
  const rows = new Map<string, StoredScoringAttempt>();
  const createdAtByKey = new Map<string, Date>();
  const repository = {
    findByIdempotencyKey: vi.fn(async (key: string) => rows.get(key) ?? null),
    save: vi.fn(async (attempt: StoredScoringAttempt) => {
      rows.set(attempt.idempotencyKey, attempt);
      createdAtByKey.set(attempt.idempotencyKey, now());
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
  const idempotency = new ScoringIdempotencyService(
    repository as unknown as ScoringAttemptRepository,
  );
  const speechScoringService = { scoreTake: vi.fn().mockResolvedValue(VERDICT) };
  const guestAttemptBudget = new GuestAttemptBudgetService(
    repository as unknown as ScoringAttemptRepository,
    now,
  );
  const foundationsService = {
    getPinyinTonesPool: vi.fn(async () => ({ tonePairs: PROMPT_PAIRS })),
  };
  const service = new SpeakingAttemptsService(
    speechScoringService as unknown as SpeechScoringService,
    idempotency,
    guestAttemptBudget,
    foundationsService as unknown as FoundationsService,
  );
  return {
    rows,
    createdAtByKey,
    repository,
    speechScoringService,
    guestAttemptBudget,
    foundationsService,
    service,
  };
}

describe("SpeakingAttemptsService (idempotent scoring)", () => {
  it("first call scores once, stores the result-only row and returns the response", async () => {
    const { rows, repository, speechScoringService, service } = makeHarness();
    const input = makeInput();

    const response = await service.submitSpeakingAttempt(input);

    expect(response).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(1);
    expect(speechScoringService.scoreTake).toHaveBeenCalledWith({
      mode: "read-aloud",
      drillId: "pair-1",
      pinyin: "ní hǎo",
      tonePattern: "3+3",
      f0: input.f0,
      audio: input.audio,
    });
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(rows.get("take-1")).toEqual({
      idempotencyKey: "take-1",
      ownerKey: "user:user-1",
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
  });

  it("replay returns the stored response with one scorer call and one save", async () => {
    const { rows, repository, speechScoringService, service } = makeHarness();

    const first = await service.submitSpeakingAttempt(makeInput());
    const second = await service.submitSpeakingAttempt(makeInput());

    expect(second).toEqual(first);
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(rows.size).toBe(1);
  });

  it("the stored record contains no audio or f0", async () => {
    const { repository, service } = makeHarness();

    await service.submitSpeakingAttempt(makeInput());

    const storedAttempt = repository.save.mock.calls[0]?.[0] as StoredScoringAttempt;
    expect(storedAttempt).toBeDefined();
    const serialized = JSON.stringify(storedAttempt);
    expect(serialized).not.toContain("ephemeral-audio-bytes");
    expect(serialized).not.toContain("buffer");
    expect(Object.keys(storedAttempt)).not.toContain("audio");
    expect(Object.keys(storedAttempt)).not.toContain("f0");
  });

  it("maps the shadowing format to the shadowing mode", async () => {
    const { rows, service } = makeHarness();

    await service.submitSpeakingAttempt(makeInput({ format: "shadowing" }));

    expect(rows.get("take-1")?.mode).toBe("shadowing");
  });

  it("a rejected scoring call is not stored and a retry with the same key re-scores", async () => {
    const { rows, repository, speechScoringService, service } = makeHarness();
    speechScoringService.scoreTake.mockRejectedValueOnce(new Error("scorer down"));

    await expect(service.submitSpeakingAttempt(makeInput())).rejects.toThrow("scorer down");
    expect(repository.save).not.toHaveBeenCalled();
    expect(rows.size).toBe(0);

    const retried = await service.submitSpeakingAttempt(makeInput());
    expect(retried).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(2);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(rows.size).toBe(1);
  });

  it("wipes the ephemeral audio buffer even on the replay path", async () => {
    const { service } = makeHarness();
    await service.submitSpeakingAttempt(makeInput());

    const replayInput = makeInput();
    await service.submitSpeakingAttempt(replayInput);

    expect(replayInput.audio.buffer.every((byte) => byte === 0)).toBe(true);
  });

  it("falls back to dictionaryPinyin when spokenPinyin is absent", async () => {
    const { service, speechScoringService, foundationsService } = makeHarness();
    foundationsService.getPinyinTonesPool.mockResolvedValue({
      tonePairs: [
        {
          id: "pair-1",
          chinese: "你好",
          dictionaryPinyin: "nǐ hǎo",
          spokenPinyin: "",
          rule: "none",
          pattern: "3+3",
        },
      ],
    });

    await service.submitSpeakingAttempt(makeInput());

    expect(speechScoringService.scoreTake).toHaveBeenCalledWith(
      expect.objectContaining({ pinyin: "nǐ hǎo", tonePattern: "3+3" }),
    );
  });

  it("rejects an unknown prompt id with ToneGateAttemptValidationError before any scoring call", async () => {
    const { service, speechScoringService, repository, rows } = makeHarness();

    await expect(
      service.submitSpeakingAttempt(makeInput({ drillId: "missing-prompt" })),
    ).rejects.toBeInstanceOf(ToneGateAttemptValidationError);
    expect(speechScoringService.scoreTake).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
    expect(rows.size).toBe(0);
  });
});

describe("SpeakingAttemptsService — guest attempt budget (Story 31-5)", () => {
  const GUEST = { ownerKey: "guest:g1", isGuest: true };

  it("guest shadowing: 3 scored tries then 4th is self_check with 0 scoring calls; read-aloud still scores", async () => {
    const { service, speechScoringService, rows } = makeHarness();

    for (let i = 1; i <= 3; i += 1) {
      const response = await service.submitSpeakingAttempt(
        makeInput({ ...GUEST, format: "shadowing", idempotencyKey: `sh-${i}` }),
      );
      expect(response).toEqual({
        status: "in_progress",
        verdict: VERDICT,
        quotaState: `Guest shadowing tries left today: ${3 - i} of 3`,
      });
    }
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(3);

    const fourth = await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, format: "shadowing", idempotencyKey: "sh-4" }),
    );

    expect(fourth).toEqual({
      status: "self_check",
      nextStep: SPEAKING_SELF_CHECK_NEXT_STEP,
      verdict: null,
      quotaState: "Guest shadowing tries left today: 0 of 3",
    });
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(3);
    expect(rows.get("sh-4")).toMatchObject({
      status: "self_check",
      verdict: null,
      failingPairs: [],
      nextStep: SPEAKING_SELF_CHECK_NEXT_STEP,
      quotaState: "Guest shadowing tries left today: 0 of 3",
    });

    // Read-aloud has its own cap and still scores.
    const readAloudFirst = await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, format: "read-aloud", idempotencyKey: "ra-1" }),
    );
    expect(readAloudFirst).toEqual({
      status: "in_progress",
      verdict: VERDICT,
      quotaState: "Guest read-aloud tries left today: 2 of 3",
    });
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(4);

    for (let i = 2; i <= 3; i += 1) {
      await service.submitSpeakingAttempt(
        makeInput({ ...GUEST, format: "read-aloud", idempotencyKey: `ra-${i}` }),
      );
    }
    const readAloudFourth = await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, format: "read-aloud", idempotencyKey: "ra-4" }),
    );

    expect(readAloudFourth.status).toBe("self_check");
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(6);
  });

  it("self_check rows do not count toward the guest quota", async () => {
    const { service, speechScoringService, rows, createdAtByKey } = makeHarness();

    await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, ownerKey: "guest:g2", format: "shadowing", idempotencyKey: "sc-1" }),
    );
    await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, ownerKey: "guest:g2", format: "shadowing", idempotencyKey: "sc-2" }),
    );
    rows.set("sc-self", {
      idempotencyKey: "sc-self",
      ownerKey: "guest:g2",
      isGuest: true,
      mode: "shadowing",
      drillId: "pair-1",
      drillIndex: 0,
      totalDrills: 2,
      attemptNumber: 1,
      status: "self_check",
      verdict: null,
      failingPairs: [],
      nextStep: SPEAKING_SELF_CHECK_NEXT_STEP,
      quotaState: "Guest shadowing tries left today: 0 of 3",
    });
    createdAtByKey.set("sc-self", new Date());

    const third = await service.submitSpeakingAttempt(
      makeInput({ ...GUEST, ownerKey: "guest:g2", format: "shadowing", idempotencyKey: "sc-3" }),
    );

    expect(third).toEqual({
      status: "in_progress",
      verdict: VERDICT,
      quotaState: "Guest shadowing tries left today: 0 of 3",
    });
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(3);
  });

  it("registered learners are never capped and get no quotaState", async () => {
    const { service, speechScoringService } = makeHarness();

    for (let i = 1; i <= 5; i += 1) {
      const response = await service.submitSpeakingAttempt(
        makeInput({ format: "shadowing", idempotencyKey: `reg-${i}` }),
      );
      expect(response).toEqual({ status: "in_progress", verdict: VERDICT });
    }
    expect(speechScoringService.scoreTake).toHaveBeenCalledTimes(5);
  });
});
