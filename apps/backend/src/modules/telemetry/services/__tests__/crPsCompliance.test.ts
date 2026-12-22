/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/crPsCompliance.test.ts
 * @description Unit tests for the Epic 47 / Story 47-8 CR and PS compliance rows. Fixtures are plain
 * records; the functions read no clock and no I/O.
 */
import { describe, it, expect } from "vitest";
import { FAST_CASUAL_BAND_BOUNDS } from "@mandarin/shared-constants";
import { ACTIVITY_EVENT_TYPES } from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../../config/gate-thresholds.js";
import {
  CR_PS_DEFINITION_IDS,
  CR_PS_READ_EVENT_TYPES,
  CrPsMissingRowError,
  buildCrPsComplianceReport,
  computeCrPsComplianceRows,
  exportCrPsComplianceReport,
  type CrPsComplianceInput,
  type CrPsComplianceRow,
  type CrPsItemMasteryFixture,
} from "../crPsCompliance";
import { SPEAKING_SESSION_EVENT_TYPE } from "../guardrailCompliance";

const WEEK_OF = new Date("2026-12-14T12:00:00Z");
const IN_WEEK = new Date("2026-12-16T09:00:00Z");

function item(itemId: string, audio: boolean, recognition = false): CrPsItemMasteryFixture {
  return { itemId, audioSpokenMastered: audio, digitalRecognitionMastered: recognition };
}

/** A complete, fully compliant fixture; tests override one field to break one row. */
function compliantInput(overrides: Partial<CrPsComplianceInput> = {}): CrPsComplianceInput {
  return {
    weekOf: WEEK_OF,
    learners: [
      {
        userId: "u1",
        weeklyStudyHours: null,
        toneGateCleared: true,
        reachedAdvancedModule: true,
        masteredSpokenCount: 0,
        pivotReadingActive: false,
      },
    ],
    events: [
      {
        userId: "u1",
        type: SPEAKING_SESSION_EVENT_TYPE,
        occurredAt: IN_WEEK,
        minutes: 120,
      },
    ],
    items: [item("a", true, true), item("b", true), item("c", false)],
    hskScopeItemIds: ["a", "b"],
    recognitionQueueItemIds: ["a", "b"],
    fastCasualQueues: [
      {
        label: "q1",
        itemsBySkillMode: { listening_speaking: 8, reading_recognition: 2, writing: 0 },
      },
    ],
    fastCasualBounds: FAST_CASUAL_BAND_BOUNDS,
    creditTransfers: [
      {
        switchId: "s1",
        pre: [item("a", true, true), item("b", true)],
        post: [item("a", true, true), item("b", true)],
        duplicateCardCount: 0,
        displayedCarryoverCount: 2,
      },
    ],
    carryoverSummaries: [
      {
        switchId: "s1",
        shownBeforeDashboard: true,
        displayedCarryoverCount: 2,
        expectedCarryoverCount: 2,
        breakdownShown: true,
      },
    ],
    beginnerDrills: [{ drillId: "d1", itemId: "c", audioSpokenMastered: false }],
    characterPreviews: [{ previewId: "p1", audioSpokenMastered: true }],
    gapQueueEntries: [
      {
        entryId: "g1",
        tier: 2,
        isHandwritingSubset: true,
        handwritingUnlocked: true,
        digitalRecognitionPassing: true,
      },
    ],
    grammarExamples: [{ exampleId: "x1", itemIds: ["a", "b"] }],
    ...overrides,
  };
}

function rowOf(rows: readonly CrPsComplianceRow[], id: string): CrPsComplianceRow {
  const row = rows.find((candidate) => candidate.definitionId === id);
  if (row === undefined) throw new Error(`test setup: no row ${id}`);
  return row;
}

describe("computeCrPsComplianceRows (Epic 47 / Story 47-8)", () => {
  it("computes all twelve rows, all compliant on the compliant fixture", () => {
    const rows = computeCrPsComplianceRows(compliantInput());

    expect(rows.map((row) => row.definitionId)).toEqual([...CR_PS_DEFINITION_IDS]);
    expect(rows.every((row) => row.compliant && !row.insufficient)).toBe(true);
    expect(rows.every((row) => row.ratio === 1)).toBe(true);
  });

  it("returns every row insufficient with value 0 on empty input, without throwing", () => {
    const rows = computeCrPsComplianceRows(
      compliantInput({
        learners: [],
        events: [],
        items: [],
        hskScopeItemIds: [],
        recognitionQueueItemIds: [],
        fastCasualQueues: [],
        creditTransfers: [],
        carryoverSummaries: [],
        beginnerDrills: [],
        characterPreviews: [],
        gapQueueEntries: [],
        grammarExamples: [],
      }),
    );

    expect(rows).toHaveLength(12);
    for (const row of rows) {
      expect(row).toMatchObject({ value: 0, ratio: 0, compliant: false, insufficient: true });
    }
  });

  describe("CR rows", () => {
    it("CR-01 fails when a learner reached an advanced module without the tone gate", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          learners: [
            {
              userId: "u1",
              weeklyStudyHours: null,
              toneGateCleared: false,
              reachedAdvancedModule: true,
              masteredSpokenCount: 0,
              pivotReadingActive: false,
            },
          ],
        }),
      );
      expect(rowOf(rows, "CR-01")).toMatchObject({ value: 1, ratio: 0, compliant: false });
    });

    it("CR-02 fails when a handwriting card is not a subset item", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          gapQueueEntries: [
            {
              entryId: "g1",
              tier: 2,
              isHandwritingSubset: false,
              handwritingUnlocked: false,
              digitalRecognitionPassing: false,
            },
          ],
        }),
      );
      expect(rowOf(rows, "CR-02")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("CR-02 fails when an HSK scope item has no recognition entry", () => {
      const rows = computeCrPsComplianceRows(compliantInput({ recognitionQueueItemIds: ["a"] }));
      expect(rowOf(rows, "CR-02")).toMatchObject({ value: 2 + 1, ratio: 0.5, compliant: false });
    });

    it("CR-03 is compliant when the weekly minutes meet the default 120-minute target", () => {
      expect(rowOf(computeCrPsComplianceRows(compliantInput()), "CR-03")).toMatchObject({
        value: 1,
        compliant: true,
      });
    });

    it("CR-03 fails when the learner logged fewer minutes than the target", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          events: [
            { userId: "u1", type: SPEAKING_SESSION_EVENT_TYPE, occurredAt: IN_WEEK, minutes: 15 },
          ],
        }),
      );
      expect(rowOf(rows, "CR-03")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("CR-04 is compliant for an 80/20/0 mix and fails for a writing item", () => {
      const clean = rowOf(computeCrPsComplianceRows(compliantInput()), "CR-04");
      expect(clean).toMatchObject({ value: 10, compliant: true });

      const writing = rowOf(
        computeCrPsComplianceRows(
          compliantInput({
            fastCasualQueues: [
              {
                label: "q1",
                itemsBySkillMode: { listening_speaking: 7, reading_recognition: 2, writing: 1 },
              },
            ],
          }),
        ),
        "CR-04",
      );
      expect(writing).toMatchObject({ compliant: false, ratio: 0 });
    });

    it("CR-05 fails when a character preview is shown before audio_spoken mastery", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({ characterPreviews: [{ previewId: "p1", audioSpokenMastered: false }] }),
      );
      expect(rowOf(rows, "CR-05")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("CR-05 fails when a learner at the pivot threshold is not on clean hanzi", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          learners: [
            {
              userId: "u1",
              weeklyStudyHours: null,
              toneGateCleared: true,
              reachedAdvancedModule: true,
              masteredSpokenCount: GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
              pivotReadingActive: false,
            },
          ],
        }),
      );
      expect(rowOf(rows, "CR-05")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("CR-06 fails when the switch creates a duplicate card", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          creditTransfers: [
            {
              switchId: "s1",
              pre: [item("a", true)],
              post: [item("a", true)],
              duplicateCardCount: 1,
              displayedCarryoverCount: 1,
            },
          ],
        }),
      );
      expect(rowOf(rows, "CR-06")).toMatchObject({ ratio: 0, compliant: false });
    });
  });

  describe("PS rows", () => {
    it("PS-01 fails when a digital_recognition state is lost across the switch", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          creditTransfers: [
            {
              switchId: "s1",
              pre: [item("a", true, true)],
              post: [item("a", true, false)],
              duplicateCardCount: 0,
              displayedCarryoverCount: 1,
            },
          ],
        }),
      );
      expect(rowOf(rows, "PS-01")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("PS-02 fails when a served beginner drill is an audio-mastered item", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          beginnerDrills: [{ drillId: "d1", itemId: "a", audioSpokenMastered: true }],
        }),
      );
      expect(rowOf(rows, "PS-02")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("PS-03 fails when the summary count differs from the expected carryover", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          carryoverSummaries: [
            {
              switchId: "s1",
              shownBeforeDashboard: true,
              displayedCarryoverCount: 1,
              expectedCarryoverCount: 2,
              breakdownShown: true,
            },
          ],
        }),
      );
      expect(rowOf(rows, "PS-03")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("PS-04 fails when a non-subset item is queued for handwriting", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          gapQueueEntries: [
            {
              entryId: "g1",
              tier: 2,
              isHandwritingSubset: false,
              handwritingUnlocked: false,
              digitalRecognitionPassing: false,
            },
          ],
        }),
      );
      expect(rowOf(rows, "PS-04")).toMatchObject({ compliant: false });
    });

    it("PS-05 fails when handwriting is unlocked before recognition is passing", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({
          gapQueueEntries: [
            {
              entryId: "g1",
              tier: 2,
              isHandwritingSubset: true,
              handwritingUnlocked: true,
              digitalRecognitionPassing: false,
            },
          ],
        }),
      );
      expect(rowOf(rows, "PS-05")).toMatchObject({ ratio: 0, compliant: false });
    });

    it("PS-06 fails when a grammar example uses an item that is not audio-mastered", () => {
      const rows = computeCrPsComplianceRows(
        compliantInput({ grammarExamples: [{ exampleId: "x1", itemIds: ["a", "c"] }] }),
      );
      expect(rowOf(rows, "PS-06")).toMatchObject({ ratio: 0, compliant: false });
    });
  });
});

describe("exportCrPsComplianceReport (AC5)", () => {
  it("throws a named CrPsMissingRowError when a row is missing", () => {
    const rows = computeCrPsComplianceRows(compliantInput()).filter(
      (row) => row.definitionId !== "PS-06",
    );

    expect(() => exportCrPsComplianceReport(rows)).toThrow(CrPsMissingRowError);
    expect(() => exportCrPsComplianceReport(rows)).toThrow(
      "Failed to export CR/PS compliance report: missing rows PS-06",
    );
  });

  it("returns the twelve rows in report order when none is missing", () => {
    const report = buildCrPsComplianceReport(compliantInput());
    expect(report.map((row) => row.definitionId)).toEqual([...CR_PS_DEFINITION_IDS]);
  });

  it("builds the report from empty input without throwing", () => {
    const report = buildCrPsComplianceReport(
      compliantInput({
        learners: [],
        events: [],
        items: [],
        hskScopeItemIds: [],
        recognitionQueueItemIds: [],
        fastCasualQueues: [],
        creditTransfers: [],
        carryoverSummaries: [],
        beginnerDrills: [],
        characterPreviews: [],
        gapQueueEntries: [],
        grammarExamples: [],
      }),
    );
    expect(report).toHaveLength(12);
  });
});

describe("event-name guard (clause 7)", () => {
  it("reads only ActivityEvent members, and never the withdrawn names", () => {
    for (const name of CR_PS_READ_EVENT_TYPES) {
      expect(ACTIVITY_EVENT_TYPES).toContain(name);
    }
    const withdrawn: readonly string[] = ["track_preference_selected", "track_switch_intent"];
    for (const name of withdrawn) {
      expect(CR_PS_READ_EVENT_TYPES as readonly string[]).not.toContain(name);
    }
  });
});
