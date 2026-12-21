/**
 * @file apps/backend/src/modules/review/services/__tests__/srsCardMapping.test.ts
 * @description Unit tests for the SrsCardState <-> ts-fsrs card mapping (Epic 45 / Story 45-04).
 */
import { describe, expect, it } from "vitest";
import { createCard, type Card } from "@mandarin/srs-core";
import type { SrsRecord } from "../../types/review.js";
import { LEGACY_REVIEW_DIFFICULTY, srsCardColumns, srsRowToCard } from "../srsCardMapping.js";

const NOW = new Date("2026-12-21T09:00:00.000Z");
const LAST = new Date("2026-12-18T09:00:00.000Z");
const DUE = new Date("2026-12-24T09:00:00.000Z");

function row(overrides: Partial<SrsRecord> = {}): SrsRecord {
  return {
    id: "srs-1",
    itemType: "word",
    itemId: "w_00001",
    studyCount: 3,
    correctCount: 2,
    lastReviewed: LAST,
    nextReview: DUE,
    intervalDays: 6,
    ...overrides,
  };
}

describe("srsRowToCard (scheduler input)", () => {
  it("returns a New card at now when there is no row", () => {
    const card = srsRowToCard(null, NOW);
    expect(card).toEqual(createCard(NOW));
    expect(card.state).toBe(0);
    expect(card.reps).toBe(0);
  });

  it("returns a New card at now when the row has no study history", () => {
    const card = srsRowToCard(row({ studyCount: 0 }), NOW);
    expect(card).toEqual(createCard(NOW));
  });

  it("maps a legacy reviewed row to a Review card with interval-as-stability", () => {
    const card = srsRowToCard(row({ studyCount: 3, intervalDays: 6, lapses: 1 }), NOW);

    expect(card.state).toBe(2); // ts-fsrs State.Review
    expect(card.stability).toBe(6);
    expect(card.difficulty).toBe(LEGACY_REVIEW_DIFFICULTY);
    expect(card.difficulty).toBe(5);
    expect(card.due).toEqual(DUE); // due unchanged
    expect(card.last_review).toEqual(LAST);
    expect(card.scheduled_days).toBe(6);
    expect(card.reps).toBe(3);
    expect(card.lapses).toBe(1);
  });

  it("treats a legacy row with no lastReviewed as a Review card without a last review", () => {
    const card = srsRowToCard(row({ lastReviewed: null }), NOW);
    expect(card.state).toBe(2);
    expect(card.last_review).toBeUndefined();
  });

  it("maps an FSRS-scheduled row (difficulty > 0) back field for field", () => {
    const card = srsRowToCard(
      row({
        studyCount: 7,
        state: "Relearning",
        difficulty: 4.2,
        stabilityDays: 12.5,
        elapsedDays: 3,
        scheduledDays: 12,
        lapses: 2,
      }),
      NOW,
    );

    expect(card.state).toBe(3); // ts-fsrs State.Relearning
    expect(card.difficulty).toBe(4.2);
    expect(card.stability).toBe(12.5);
    expect(card.elapsed_days).toBe(3);
    expect(card.scheduled_days).toBe(12);
    expect(card.reps).toBe(7);
    expect(card.lapses).toBe(2);
    expect(card.due).toEqual(DUE);
    expect(card.learning_steps).toBe(0);
  });
});

describe("srsCardColumns (scheduler output)", () => {
  it("maps every ts-fsrs state to its SrsState name", () => {
    const base: Card = createCard(NOW);
    const names = [0, 1, 2, 3].map((state) => srsCardColumns({ ...base, state }).state);
    expect(names).toEqual(["New", "Learning", "Review", "Relearning"]);
  });

  it("returns the FSRS columns a scheduled card persists", () => {
    const card: Card = {
      ...createCard(NOW),
      state: 2,
      stability: 8.2956,
      difficulty: 3.31,
      elapsed_days: 2,
      scheduled_days: 8,
      lapses: 1,
    };

    expect(srsCardColumns(card)).toEqual({
      state: "Review",
      stabilityDays: 8.2956,
      difficulty: 3.31,
      elapsedDays: 2,
      scheduledDays: 8,
      lapses: 1,
    });
  });

  it("round-trips an FSRS-scheduled row through the mapping", () => {
    const stored = {
      studyCount: 4,
      state: "Review" as const,
      difficulty: 5.5,
      stabilityDays: 9,
      elapsedDays: 1,
      scheduledDays: 9,
      lapses: 0,
    };
    const columns = srsCardColumns(srsRowToCard(row(stored), NOW));
    expect(columns).toEqual({
      state: "Review",
      stabilityDays: 9,
      difficulty: 5.5,
      elapsedDays: 1,
      scheduledDays: 9,
      lapses: 0,
    });
  });
});
