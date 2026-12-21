/**
 * The one parity suite. Each workspace (apps/backend, apps/frontend) passes its own `runParityCase`
 * import from `@mandarin/srs-core` into `defineParitySuite`, so the same fixture file is run
 * through the engine as each runtime loads it. Comparison is exact equality on the serialized
 * output; nothing here derives an expected value from the engine.
 */
import { describe, expect, it } from "vitest";
import fixture from "../fixtures/parity.json";
import type { ParityCase, ParityFixture, ParityParamSet } from "@mandarin/srs-core";

type Runner = (paramSet: ParityParamSet, fixtureCase: ParityCase) => unknown;

interface Expected {
  readonly error?: string;
  readonly initial?: { state: number };
  readonly steps?: ReadonlyArray<{
    card: { state: number; lapses: number };
    log: { rating: number };
  }>;
}

const parityFixture = fixture as ParityFixture;

function expectedOf(fixtureCase: ParityCase): Expected {
  return fixtureCase.expect as Expected;
}

export function defineParitySuite(run: Runner): void {
  describe("srs-core parity fixtures", () => {
    it("covers all four states, all three grades, lapses and both retention bounds", () => {
      const cases = parityFixture.cases;
      const states = new Set<number>();
      const grades = new Set<string>();
      let lapsed = false;
      const retentions = new Set<number>();
      for (const fixtureCase of cases) {
        const expected = expectedOf(fixtureCase);
        for (const step of fixtureCase.history) grades.add(step.grade);
        if (expected.error !== undefined) continue;
        if (expected.initial) states.add(expected.initial.state);
        for (const step of expected.steps ?? []) {
          states.add(step.card.state);
          if (step.card.lapses > 0) lapsed = true;
        }
        retentions.add(parityFixture.paramSets[fixtureCase.paramSet].requestRetention);
      }
      const rejected = new Set(
        cases
          .filter((c) => expectedOf(c).error === "InvalidRetentionError")
          .map((c) => parityFixture.paramSets[c.paramSet].requestRetention),
      );
      expect([...states].sort()).toEqual([0, 1, 2, 3]);
      expect([...grades].sort()).toEqual(["again", "easy", "good"]);
      expect(lapsed).toBe(true);
      expect([...retentions].sort()).toEqual([0.85, 0.9]);
      expect([...rejected].sort()).toEqual([0.84, 0.91]);
    });

    for (const fixtureCase of parityFixture.cases) {
      it(`matches the fixture exactly: ${fixtureCase.id}`, () => {
        const paramSet = parityFixture.paramSets[fixtureCase.paramSet];
        expect(run(paramSet, fixtureCase)).toStrictEqual(fixtureCase.expect);
      });
    }
  });
}
