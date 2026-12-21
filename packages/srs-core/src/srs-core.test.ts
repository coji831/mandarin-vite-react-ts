import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Rating } from "ts-fsrs";
import {
  DEFAULT_PARAMS,
  FSRS_VERSION,
  InvalidRetentionError,
  InvalidWeightsError,
  createCard,
  getRetrievability,
  next,
  repeat,
  rollback,
  type SrsParams,
} from "./index";

const NOW = new Date("2026-12-21T09:00:00.000Z");
const LATER = new Date("2026-12-23T09:00:00.000Z");
const here = dirname(fileURLToPath(import.meta.url));

function paramsWithRetention(requestRetention: number): SrsParams {
  return { requestRetention, weights: DEFAULT_PARAMS.weights };
}

describe("default parameters", () => {
  it("ships 21 finite FSRS-6 weights", () => {
    expect(DEFAULT_PARAMS.weights).toHaveLength(21);
    expect(DEFAULT_PARAMS.weights.every((w) => Number.isFinite(w))).toBe(true);
  });

  it("defaults requestRetention to 0.90 and fsrsVersion to fsrs-6", () => {
    expect(DEFAULT_PARAMS.requestRetention).toBe(0.9);
    expect(FSRS_VERSION).toBe("fsrs-6");
  });

  it("pins ts-fsrs to an exact version with no range character", () => {
    const pkg = JSON.parse(readFileSync(resolve(here, "../package.json"), "utf8")) as {
      name: string;
      dependencies: Record<string, string>;
    };
    expect(pkg.name).toBe("@mandarin/srs-core");
    expect(pkg.dependencies["ts-fsrs"]).toBe("5.4.1");
  });
});

describe("requestRetention band", () => {
  it.each([0.84, 0.91, 0, 1, Number.NaN])("rejects %s with InvalidRetentionError", (value) => {
    expect(() => repeat(createCard(NOW), NOW, paramsWithRetention(value))).toThrow(
      InvalidRetentionError,
    );
  });

  it.each([0.85, 0.9])("accepts %s at the band edges", (value) => {
    expect(() => repeat(createCard(NOW), NOW, paramsWithRetention(value))).not.toThrow();
  });

  it("rejects a weight vector that is not 21 finite values", () => {
    expect(() =>
      repeat(createCard(NOW), NOW, { requestRetention: 0.9, weights: [1, 2, 3] }),
    ).toThrow(InvalidWeightsError);
  });
});

describe("deterministic scheduling with explicit now", () => {
  it("repeat returns the same preview for the same input", () => {
    const a = repeat(createCard(NOW), NOW);
    const b = repeat(createCard(NOW), NOW);
    expect(a).toEqual(b);
    expect(a[Rating.Again].card.due.getTime()).toBeLessThan(a[Rating.Easy].card.due.getTime());
  });

  it("next returns identical output for identical input", () => {
    const first = next(createCard(NOW), NOW, "good");
    const second = next(createCard(NOW), NOW, "good");
    expect(first.card).toEqual(second.card);
    expect(first.log).toEqual(second.log);
    expect(first.card.reps).toBe(1);
    expect(first.card.due.getTime()).toBeGreaterThan(NOW.getTime());
  });

  it("next maps again to the Again rating (1)", () => {
    const outcome = next(createCard(NOW), NOW, "again");
    expect(outcome.log.rating).toBe(Rating.Again);
  });

  it("getRetrievability is in [0, 1] and decays with time", () => {
    const reviewed = next(createCard(NOW), NOW, "good").card;
    const soon = getRetrievability(reviewed, NOW);
    const late = getRetrievability(reviewed, LATER);
    expect(soon).toBeGreaterThanOrEqual(0);
    expect(soon).toBeLessThanOrEqual(1);
    expect(late).toBeLessThan(soon);
  });

  it("rollback restores the card as it was before the review", () => {
    const before = createCard(NOW);
    const outcome = next(before, NOW, "good");
    const restored = rollback(outcome.card, outcome.log);
    expect(restored.reps).toBe(before.reps);
    expect(restored.state).toBe(before.state);
    expect(restored.due.getTime()).toBe(before.due.getTime());
  });
});
