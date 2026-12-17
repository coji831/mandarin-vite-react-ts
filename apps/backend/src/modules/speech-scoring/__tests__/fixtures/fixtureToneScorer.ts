/**
 * @file apps/backend/src/modules/speech-scoring/__tests__/fixtures/fixtureToneScorer.ts
 * @description Test-only fixture implementing the `ToneScorer` seam (Epic 31 /
 * Story 31-2). Lives under `__tests__/` so `tsconfig.build.json` excludes it —
 * there is no production stub/mock scorer.
 *
 * Options:
 *   - `verdict` — return one provided verdict for every call
 *   - `verdicts` — return a provided list in call order (last one repeats)
 *   - `error` — reject with the given error
 *   - `delayMs` — wait before returning (latency-budget tests)
 * Recorded inputs: both `score.mock.calls` and `calls`.
 */
import { vi } from "vitest";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import { parseTonePattern, type ScoredTone } from "../../services/tone-sandhi.js";
import type { ToneScorer, ToneScoringInput } from "../../types/index.js";

export interface FixtureToneScorerOptions {
  verdict?: ToneScoreVerdict;
  verdicts?: ToneScoreVerdict[];
  error?: Error;
  delayMs?: number;
}

const TONE_LABEL: Record<ScoredTone, string> = {
  1: "mā",
  2: "má",
  3: "mǎ",
  4: "mà",
  5: "ma",
};

/** Deterministic verdict derived from the input's tone pattern (default 2 pass syllables). */
export function defaultFixtureVerdict(input: ToneScoringInput): ToneScoreVerdict {
  const parsed = parseTonePattern(input.tonePattern);
  const tones: readonly ScoredTone[] = parsed.length > 0 ? parsed : [1, 2];
  const syllables = tones.map((tone, index) => ({
    index,
    tone,
    verdict: "pass" as const,
    label: TONE_LABEL[tone],
  }));
  return {
    syllables,
    summary: `Fixture verdict for ${input.drillId} (${syllables.length} syllables passed)`,
  };
}

export function createFixtureToneScorer(options: FixtureToneScorerOptions = {}) {
  const calls: ToneScoringInput[] = [];
  let callCount = 0;

  const score = vi.fn(async (input: ToneScoringInput): Promise<ToneScoreVerdict> => {
    calls.push(input);
    const callIndex = callCount;
    callCount += 1;

    if (options.delayMs && options.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
    if (options.error) throw options.error;

    const provided = options.verdicts;
    if (provided && provided.length > 0) {
      const verdict = provided[Math.min(callIndex, provided.length - 1)];
      if (verdict) return verdict;
    }
    if (options.verdict) return options.verdict;
    return defaultFixtureVerdict(input);
  });

  const scorer: ToneScorer = { score };
  return { scorer, score, calls };
}

export type FixtureToneScorer = ReturnType<typeof createFixtureToneScorer>;
