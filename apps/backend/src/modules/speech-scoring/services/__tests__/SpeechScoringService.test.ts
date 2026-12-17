/**
 * @file apps/backend/src/modules/speech-scoring/services/__tests__/SpeechScoringService.test.ts
 * @description Unit + contract tests for `SpeechScoringService` and the M1
 * not-configured binding (Epic 31 / Story 31-2): fixture scorer seam, audio
 * wipe after the score (F-02), latency budget → `ScoringLatencyExceededError`
 * (F-03), scorer failure → `ScorerUnavailableError`, no fallback pass, and the
 * p95 fixture-scorer latency contract (< 1500 ms for an isolated tone pair).
 */
import { describe, it, expect } from "vitest";
import { performance } from "node:perf_hooks";
import type { ToneScoringInput } from "../../types/index.js";
import { SCORING_LATENCY_BUDGET_MS } from "../../constants.js";
import { NotConfiguredToneScorer } from "../NotConfiguredToneScorer.js";
import { SpeechScoringService } from "../SpeechScoringService.js";
import { ScorerUnavailableError, ScoringLatencyExceededError } from "../scorer-errors.js";
import { createFixtureToneScorer } from "../../__tests__/fixtures/fixtureToneScorer.js";

function makeInput(overrides: Partial<ToneScoringInput> = {}): ToneScoringInput {
  return {
    mode: "gate",
    drillId: "gate-01",
    pinyin: "mā má",
    tonePattern: "1+2",
    f0: [
      { tMs: 0, hz: 200 },
      { tMs: 200, hz: null },
    ],
    audio: {
      buffer: Buffer.from("ephemeral-audio-bytes"),
      mimeType: "audio/webm",
      filename: "take.webm",
    },
    ...overrides,
  };
}

async function captureRejection(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error("expected rejection");
    },
    (error: unknown) => error,
  );
}

describe("SpeechScoringService", () => {
  it("calls the injected fixture scorer once with the input and wipes the audio buffer", async () => {
    const fixture = createFixtureToneScorer();
    const service = new SpeechScoringService(fixture.scorer);
    const input = makeInput();

    const verdict = await service.scoreTake(input);

    expect(fixture.score).toHaveBeenCalledTimes(1);
    expect(fixture.score.mock.calls[0]?.[0]).toBe(input);
    expect(verdict.syllables).toHaveLength(2);
    expect(verdict.syllables.map((syllable) => syllable.verdict)).toEqual(["pass", "pass"]);
    expect(input.audio.buffer.length).toBeGreaterThan(0);
    expect(input.audio.buffer.every((byte) => byte === 0)).toBe(true);
  });

  it("rejects with ScoringLatencyExceededError when the scorer exceeds the budget", async () => {
    const fixture = createFixtureToneScorer({ delayMs: 80 });
    const service = new SpeechScoringService(fixture.scorer, 20);
    const input = makeInput();

    const error = await captureRejection(service.scoreTake(input));

    expect(error).toBeInstanceOf(ScoringLatencyExceededError);
    expect(input.audio.buffer.every((byte) => byte === 0)).toBe(true);
  });

  it("maps an arbitrary scorer rejection to ScorerUnavailableError and never a verdict", async () => {
    const fixture = createFixtureToneScorer({ error: new Error("vendor down") });
    const service = new SpeechScoringService(fixture.scorer);
    const input = makeInput();

    const error = await captureRejection(service.scoreTake(input));

    expect(error).toBeInstanceOf(ScorerUnavailableError);
    expect(input.audio.buffer.every((byte) => byte === 0)).toBe(true);
  });

  it("passes through the seam's own error types unchanged", async () => {
    const fixture = createFixtureToneScorer({ error: new ScoringLatencyExceededError(1500) });
    const service = new SpeechScoringService(fixture.scorer);

    const error = await captureRejection(service.scoreTake(makeInput()));

    expect(error).toBeInstanceOf(ScoringLatencyExceededError);
  });

  it("NotConfiguredToneScorer always errors with ScorerUnavailableError in M1", async () => {
    const scorer = new NotConfiguredToneScorer();
    const directError = await captureRejection(scorer.score(makeInput()));
    expect(directError).toBeInstanceOf(ScorerUnavailableError);
    expect((directError as Error).message).toContain("M1");

    const service = new SpeechScoringService(new NotConfiguredToneScorer());
    const serviceError = await captureRejection(service.scoreTake(makeInput()));
    expect(serviceError).toBeInstanceOf(ScorerUnavailableError);
  });

  it("p95 fixture-scorer round trip for an isolated tone pair is under the 1500 ms budget", async () => {
    const fixture = createFixtureToneScorer();
    const service = new SpeechScoringService(fixture.scorer);
    const durations: number[] = [];

    for (let index = 0; index < 20; index += 1) {
      const input = makeInput({ drillId: `gate-${String(index + 1).padStart(2, "0")}` });
      const start = performance.now();
      const verdict = await service.scoreTake(input);
      durations.push(performance.now() - start);
      expect(verdict.syllables).toHaveLength(2);
    }

    durations.sort((a, b) => a - b);
    const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
    expect(SCORING_LATENCY_BUDGET_MS).toBe(1500);
    expect(p95).toBeLessThan(SCORING_LATENCY_BUDGET_MS);
  });
});
