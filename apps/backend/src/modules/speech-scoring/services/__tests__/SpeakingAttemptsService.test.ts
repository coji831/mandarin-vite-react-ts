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
import type { SpeechScoringService } from "../SpeechScoringService.js";
import type { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";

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

function makeHarness() {
  const rows = new Map<string, StoredScoringAttempt>();
  const repository = {
    findByIdempotencyKey: vi.fn(async (key: string) => rows.get(key) ?? null),
    save: vi.fn(async (attempt: StoredScoringAttempt) => {
      rows.set(attempt.idempotencyKey, attempt);
      return attempt;
    }),
  };
  const idempotency = new ScoringIdempotencyService(
    repository as unknown as ScoringAttemptRepository,
  );
  const speechScoringService = { scoreTake: vi.fn().mockResolvedValue(VERDICT) };
  const service = new SpeakingAttemptsService(
    speechScoringService as unknown as SpeechScoringService,
    idempotency,
  );
  return { rows, repository, speechScoringService, service };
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
      pinyin: "pair-1",
      tonePattern: "",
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
});
