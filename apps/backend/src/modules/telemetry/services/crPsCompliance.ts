/**
 * @file apps/backend/src/modules/telemetry/services/crPsCompliance.ts
 * @description Epic 47 / Story 47-8: CR-01..06 and PS-01..06 compliance rows (pure, no I/O, no clock).
 *
 * Each row checks one curriculum (CR) or path-switcher (PS) rule from the research pack, Stage 2
 * Curriculum Specification (section 6) and Stage 2 Technical Specification (section 6). The rule
 * text is the research Testable Acceptance Criterion for that row; no definition is added here.
 *
 * Every row reports `value` (the number of units it evaluated), `ratio` (compliant units over
 * evaluated units), `compliant` (`ratio >= CR_PS_COMPLIANT_RATIO`, so the rule must hold for every
 * unit) and `insufficient` (no unit to evaluate). An empty row returns value 0 with
 * `insufficient: true` and is never compliant; it is not an error.
 *
 * The one failure is the missing row: `exportCrPsComplianceReport` throws
 * `CrPsMissingRowError` when any of the twelve definition ids is absent (AC5).
 *
 * Only `ActivityEvent` names that are members of `ACTIVITY_EVENT_TYPES` are read, and only
 * `speaking_session_logged` is read as an event (CR-03). The two preference and switch-intent names
 * withdrawn by Epic 47 are never read. The rest of each row is fixture state.
 * Rows that have two clauses (CR-02, CR-05) take the lower of the two clause ratios.
 */

import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import {
  computeWeeklySpeakingMinutes,
  resolveSpeakingTargetMinutes,
  SPEAKING_SESSION_EVENT_TYPE,
  type GuardrailEventRecord,
} from "./guardrailCompliance.js";
import {
  computeCompositionSanity,
  type ComposedQueueFixture,
  type CompositionBounds,
} from "./compositionSanity.js";

/** The twelve compliance row ids, in report order. */
export const CR_PS_DEFINITION_IDS = [
  "CR-01",
  "CR-02",
  "CR-03",
  "CR-04",
  "CR-05",
  "CR-06",
  "PS-01",
  "PS-02",
  "PS-03",
  "PS-04",
  "PS-05",
  "PS-06",
] as const;

/** One compliance row id. */
export type CrPsDefinitionId = (typeof CR_PS_DEFINITION_IDS)[number];

/** Pack name of each row (the row names from the Epic 47 binding AC 5). */
export const CR_PS_ROW_LABELS: Readonly<Record<CrPsDefinitionId, string>> = {
  "CR-01": "Shared Pinyin & tone lock-in",
  "CR-02": "Recognition vs handwriting split",
  "CR-03": "Speaking quota",
  "CR-04": "Fast Casual 80/20/0",
  "CR-05": "Rolling lag / pivot trigger",
  "CR-06": "Zero-reset bridge",
  "PS-01": "Zero-duplicate credit transfer",
  "PS-02": "Beginner audio suppression",
  "PS-03": "Carryover summary visibility",
  "PS-04": "Handwriting subset filter",
  "PS-05": "Recognition-before-handwriting",
  "PS-06": "Grammar-on-known-words",
};

/**
 * The ratio a row must reach to be compliant. Every rule in the research pack is absolute
 * ("cannot", "zero", "never", "100%"), so the single compliant ratio is full compliance.
 */
export const CR_PS_COMPLIANT_RATIO = 1;

/** Empty-input value reported for a row with nothing to evaluate. */
export const CR_PS_EMPTY_VALUE = 0;

/** Empty-input ratio reported for a row with nothing to evaluate. */
export const CR_PS_EMPTY_RATIO = 0;

/** Gap-queue tier of the Handwriting Gap Queue (research Technical Spec section 4.1, Tier 2). */
export const GAP_QUEUE_HANDWRITING_TIER = 2;

/** Gap-queue tier of the Grammar-on-Known-Words Gap Queue (Technical Spec section 4.1, Tier 3). */
export const GAP_QUEUE_GRAMMAR_TIER = 3;

/** Expected `ActivityEvent` names this module reads (CR-03 only). */
export const CR_PS_READ_EVENT_TYPES = [SPEAKING_SESSION_EVENT_TYPE] as const;

/** Named error: the report export was given a row set that is missing one or more rows. */
export class CrPsMissingRowError extends Error {
  readonly missing: readonly CrPsDefinitionId[];

  constructor(missing: readonly CrPsDefinitionId[]) {
    super(`Failed to export CR/PS compliance report: missing rows ${missing.join(", ")}`);
    this.name = "CrPsMissingRowError";
    this.missing = missing;
  }
}

/** One computed compliance row. */
export interface CrPsComplianceRow {
  definitionId: CrPsDefinitionId;
  label: string;
  /** Units evaluated by the row (items, learners, switches, drills, examples or entries). */
  value: number;
  /** Compliant units over evaluated units; 0 when nothing was evaluated. */
  ratio: number;
  /** True when `ratio >= CR_PS_COMPLIANT_RATIO` and the row is not insufficient. */
  compliant: boolean;
  /** True when no unit was evaluated. */
  insufficient: boolean;
}

/** Mastery state of one canonical item as far as the rows read it. */
export interface CrPsItemMasteryFixture {
  itemId: string;
  audioSpokenMastered: boolean;
  digitalRecognitionMastered: boolean;
}

/** One learner's state as far as the rows read it. */
export interface CrPsLearnerFixture {
  userId: string;
  /** Per-learner weekly study hours; `null` gives the default speaking target. */
  weeklyStudyHours: number | null;
  /** The baseline tone-pair gate has been cleared (fixture state; the gate itself is owned by tone-gate). */
  toneGateCleared: boolean;
  /** The learner has reached an advanced track module. */
  reachedAdvancedModule: boolean;
  /** Count of items with `audio_spoken` mastered. */
  masteredSpokenCount: number;
  /** The clean-hanzi reading pivot is active for the learner. */
  pivotReadingActive: boolean;
}

/** One Fast Casual to Standard HSK credit transfer, before and after the switch. */
export interface CrPsCreditTransferFixture {
  switchId: string;
  /** Overlapping HSK items and their state before the switch. */
  pre: readonly CrPsItemMasteryFixture[];
  /** The same items and their state after the switch. */
  post: readonly CrPsItemMasteryFixture[];
  /** Duplicate flashcard records created by the switch. */
  duplicateCardCount: number;
  /** Carried-over word count shown on the transition screen. */
  displayedCarryoverCount: number;
}

/** The carryover summary shown after a switch (PS-03). */
export interface CrPsCarryoverSummaryFixture {
  switchId: string;
  /** The summary rendered before the HSK dashboard loaded. */
  shownBeforeDashboard: boolean;
  displayedCarryoverCount: number;
  expectedCarryoverCount: number;
  /** The breakdown by Recognition, Handwriting Subset and Grammar is shown. */
  breakdownShown: boolean;
}

/** One beginner Pinyin or isolated audio-intro drill that was served (PS-02). */
export interface CrPsBeginnerDrillFixture {
  drillId: string;
  itemId: string;
  /** The item was `audio_spoken` mastered when the drill was served. */
  audioSpokenMastered: boolean;
}

/** One character preview shown to a learner (CR-05 rolling lag). */
export interface CrPsCharacterPreviewFixture {
  previewId: string;
  /** The previewed item was `audio_spoken` mastered when the preview was shown. */
  audioSpokenMastered: boolean;
}

/** One entry of a gap queue (research Technical Spec section 4). */
export interface CrPsGapQueueEntryFixture {
  entryId: string;
  /** Gap-queue tier, 1 to 4. */
  tier: number;
  isHandwritingSubset: boolean;
  /** The handwriting card is unlocked in the queue. */
  handwritingUnlocked: boolean;
  /** `digital_recognition` has reached passing status for the item. */
  digitalRecognitionPassing: boolean;
}

/** One grammar example and the items it uses (PS-06). */
export interface CrPsGrammarExampleFixture {
  exampleId: string;
  itemIds: readonly string[];
}

/** Everything the twelve rows read. Inputs are passed in; the module performs no I/O. */
export interface CrPsComplianceInput {
  /** The ISO week that CR-03 measures (any instant in that week, UTC Monday start). */
  weekOf: Date;
  learners: readonly CrPsLearnerFixture[];
  /** Activity records for CR-03; only `speaking_session_logged` rows are counted. */
  events: readonly GuardrailEventRecord[];
  /** Canonical item states, used by PS-06 to look up example items. */
  items: readonly CrPsItemMasteryFixture[];
  /** HSK items in the v1 scope (HSK 1-2). */
  hskScopeItemIds: readonly string[];
  /** Item ids that have a recognition queue entry. */
  recognitionQueueItemIds: readonly string[];
  /** Served composed queues for a Fast Casual learner in months 1-3 (CR-04). */
  fastCasualQueues: readonly ComposedQueueFixture[];
  /** Bounds for the Fast Casual check. */
  fastCasualBounds: CompositionBounds;
  creditTransfers: readonly CrPsCreditTransferFixture[];
  carryoverSummaries: readonly CrPsCarryoverSummaryFixture[];
  beginnerDrills: readonly CrPsBeginnerDrillFixture[];
  characterPreviews: readonly CrPsCharacterPreviewFixture[];
  gapQueueEntries: readonly CrPsGapQueueEntryFixture[];
  grammarExamples: readonly CrPsGrammarExampleFixture[];
}

/** Evaluated units of one clause and how many of them were compliant. */
interface ClauseMeasure {
  evaluated: number;
  compliant: number;
}

/** Share of a clause, or 0 when nothing was evaluated. */
function clauseRatio(measure: ClauseMeasure): number {
  return measure.evaluated === 0 ? CR_PS_EMPTY_RATIO : measure.compliant / measure.evaluated;
}

/** Count the units of `values` that satisfy `predicate`. */
function measureOf<T>(values: readonly T[], predicate: (value: T) => boolean): ClauseMeasure {
  let compliant = 0;
  for (const value of values) {
    if (predicate(value)) compliant += 1;
  }
  return { evaluated: values.length, compliant };
}

/**
 * Build one row from its clauses. The row ratio is the lowest clause ratio among the clauses with
 * units to evaluate. A row with no evaluated unit in any clause is insufficient.
 */
function buildRow(
  definitionId: CrPsDefinitionId,
  clauses: readonly ClauseMeasure[],
): CrPsComplianceRow {
  const evaluatedClauses = clauses.filter((clause) => clause.evaluated > 0);
  const insufficient = evaluatedClauses.length === 0;
  const value = clauses.reduce((sum, clause) => sum + clause.evaluated, 0);
  const ratio = insufficient ? CR_PS_EMPTY_RATIO : Math.min(...evaluatedClauses.map(clauseRatio));
  return {
    definitionId,
    label: CR_PS_ROW_LABELS[definitionId],
    value: insufficient ? CR_PS_EMPTY_VALUE : value,
    ratio,
    compliant: !insufficient && ratio >= CR_PS_COMPLIANT_RATIO,
    insufficient,
  };
}

/** Item lookup keyed by item id, so PS-06 can read example items. */
function indexItems(items: readonly CrPsItemMasteryFixture[]): Map<string, CrPsItemMasteryFixture> {
  return new Map(items.map((item) => [item.itemId, item]));
}

/** CR-01: a learner who reached an advanced module has passed the tone-pair gate. */
function computeCr01(input: CrPsComplianceInput): CrPsComplianceRow {
  const advanced = input.learners.filter((learner) => learner.reachedAdvancedModule);
  return buildRow("CR-01", [measureOf(advanced, (learner) => learner.toneGateCleared)]);
}

/** CR-02: recognition covers every HSK scope item, and handwriting cards are subset-only. */
function computeCr02(input: CrPsComplianceInput): CrPsComplianceRow {
  const recognized = new Set(input.recognitionQueueItemIds);
  const coverage = measureOf(input.hskScopeItemIds, (itemId) => recognized.has(itemId));
  const handwriting = input.gapQueueEntries.filter(
    (entry) => entry.tier === GAP_QUEUE_HANDWRITING_TIER,
  );
  const subsetOnly = measureOf(handwriting, (entry) => entry.isHandwritingSubset);
  return buildRow("CR-02", [coverage, subsetOnly]);
}

/** CR-03: each learner's speaking minutes in the week meet the learner's target. */
function computeCr03(input: CrPsComplianceInput): CrPsComplianceRow {
  const met = measureOf(input.learners, (learner) => {
    const target = resolveSpeakingTargetMinutes(learner.weeklyStudyHours);
    const weekly = computeWeeklySpeakingMinutes(input.events, {
      userId: learner.userId,
      weekOf: input.weekOf,
      targetMinutes: target,
    });
    return weekly.value >= target;
  });
  return buildRow("CR-03", [met]);
}

/** CR-04: the Fast Casual served mix sits inside the 80/20/0 band with no writing item. */
function computeCr04(input: CrPsComplianceInput): CrPsComplianceRow {
  const sanity = computeCompositionSanity(input.fastCasualQueues, input.fastCasualBounds);
  const mixMeasure: ClauseMeasure = sanity.insufficient
    ? { evaluated: 0, compliant: 0 }
    : { evaluated: 1, compliant: sanity.outOfBand.length === 0 ? 1 : 0 };
  const row = buildRow("CR-04", [mixMeasure]);
  return { ...row, value: sanity.totalItems };
}

/**
 * CR-05: character previews appear only for `audio_spoken` mastered items, and every learner at or
 * above the pivot threshold is on clean hanzi. Both clauses are checked; the lower ratio is kept.
 */
function computeCr05(input: CrPsComplianceInput): CrPsComplianceRow {
  const previewLag = measureOf(input.characterPreviews, (preview) => preview.audioSpokenMastered);
  const pivotThreshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
  const eligibleForPivot = input.learners.filter(
    (learner) => learner.masteredSpokenCount >= pivotThreshold,
  );
  const pivot = measureOf(eligibleForPivot, (learner) => learner.pivotReadingActive);
  return buildRow("CR-05", [previewLag, pivot]);
}

/** CR-06: a switch keeps every audio_spoken state, creates no duplicate and shows the carried count. */
function computeCr06(input: CrPsComplianceInput): CrPsComplianceRow {
  return buildRow("CR-06", [
    measureOf(input.creditTransfers, (transfer) => {
      const preAudio = transfer.pre.filter((item) => item.audioSpokenMastered);
      const postById = indexItems(transfer.post);
      const audioPreserved = preAudio.every(
        (item) => postById.get(item.itemId)?.audioSpokenMastered === true,
      );
      return (
        audioPreserved &&
        transfer.duplicateCardCount === 0 &&
        transfer.displayedCarryoverCount === preAudio.length
      );
    }),
  ]);
}

/** PS-01: a switch creates zero duplicates and keeps 100% of audio_spoken and digital_recognition. */
function computePs01(input: CrPsComplianceInput): CrPsComplianceRow {
  return buildRow("PS-01", [
    measureOf(input.creditTransfers, (transfer) => {
      const postById = indexItems(transfer.post);
      const preserved = transfer.pre.every((item) => {
        const after = postById.get(item.itemId);
        if (after === undefined) return false;
        const audioOk = !item.audioSpokenMastered || after.audioSpokenMastered;
        const recognitionOk = !item.digitalRecognitionMastered || after.digitalRecognitionMastered;
        return audioOk && recognitionOk;
      });
      return preserved && transfer.duplicateCardCount === 0;
    }),
  ]);
}

/** PS-02: no served beginner drill is an item that is audio-and-meaning mastered. */
function computePs02(input: CrPsComplianceInput): CrPsComplianceRow {
  return buildRow("PS-02", [
    measureOf(input.beginnerDrills, (drill) => !drill.audioSpokenMastered),
  ]);
}

/** PS-03: the carryover summary is shown before the dashboard, with exact counts and the breakdown. */
function computePs03(input: CrPsComplianceInput): CrPsComplianceRow {
  return buildRow("PS-03", [
    measureOf(
      input.carryoverSummaries,
      (summary) =>
        summary.shownBeforeDashboard &&
        summary.breakdownShown &&
        summary.displayedCarryoverCount === summary.expectedCarryoverCount,
    ),
  ]);
}

/** PS-04: every Handwriting Gap Queue entry is a handwriting-subset item. */
function computePs04(input: CrPsComplianceInput): CrPsComplianceRow {
  const handwriting = input.gapQueueEntries.filter(
    (entry) => entry.tier === GAP_QUEUE_HANDWRITING_TIER,
  );
  return buildRow("PS-04", [measureOf(handwriting, (entry) => entry.isHandwritingSubset)]);
}

/** PS-05: a handwriting card is unlocked only once digital recognition is passing. */
function computePs05(input: CrPsComplianceInput): CrPsComplianceRow {
  const unlocked = input.gapQueueEntries.filter(
    (entry) => entry.tier === GAP_QUEUE_HANDWRITING_TIER && entry.handwritingUnlocked,
  );
  return buildRow("PS-05", [measureOf(unlocked, (entry) => entry.digitalRecognitionPassing)]);
}

/** PS-06: every grammar example uses only audio_spoken mastered items. */
function computePs06(input: CrPsComplianceInput): CrPsComplianceRow {
  const items = indexItems(input.items);
  return buildRow("PS-06", [
    measureOf(input.grammarExamples, (example) =>
      example.itemIds.every((itemId) => items.get(itemId)?.audioSpokenMastered === true),
    ),
  ]);
}

/** Compute all twelve rows from the input, in report order. Empty input gives insufficient rows. */
export function computeCrPsComplianceRows(input: CrPsComplianceInput): CrPsComplianceRow[] {
  return [
    computeCr01(input),
    computeCr02(input),
    computeCr03(input),
    computeCr04(input),
    computeCr05(input),
    computeCr06(input),
    computePs01(input),
    computePs02(input),
    computePs03(input),
    computePs04(input),
    computePs05(input),
    computePs06(input),
  ];
}

/**
 * Export the compliance report. Throws `CrPsMissingRowError` when any of the twelve definition ids
 * is absent from `rows` (AC5). The returned rows follow `CR_PS_DEFINITION_IDS` order.
 */
export function exportCrPsComplianceReport(
  rows: readonly CrPsComplianceRow[],
): CrPsComplianceRow[] {
  const present = new Set(rows.map((row) => row.definitionId));
  const missing = CR_PS_DEFINITION_IDS.filter((id) => !present.has(id));
  if (missing.length > 0) {
    throw new CrPsMissingRowError(missing);
  }
  return CR_PS_DEFINITION_IDS.map((id) => rows.find((row) => row.definitionId === id)!);
}

/** Compute the twelve rows and export them as one report (fails on a missing row). */
export function buildCrPsComplianceReport(input: CrPsComplianceInput): CrPsComplianceRow[] {
  return exportCrPsComplianceReport(computeCrPsComplianceRows(input));
}
