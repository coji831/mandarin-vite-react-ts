/**
 * @file apps/backend/src/modules/study/types/index.ts
 * @description Shared types and seams for the study module (Epic 35 / Story 35-5).
 *
 * The wire shape is the shared `StudyQueueResponse` contract from
 * `@mandarin/shared-types` — this module never redefines it. Internally the
 * composer consumes a `StudyCandidateProvider` seam so candidate rules
 * (recognition reachability, writing-subset filter, grammar ordering, PS-02,
 * interleaving, chunk frames) can grow behind it without changing the route or
 * the band allocator.
 */
import type {
  FormulaicChunkFrame,
  LearningTrack,
  SkillDimension,
  StudyQueueBand,
  StudyQueueBlock,
  StudyQueueItem,
  StudyQueueItemKind,
  StudyQueueResponse,
  StudySkillMode,
} from "@mandarin/shared-types";

/** Registered caller identity. Guests are represented by `null`. */
export interface StudyQueueIdentity {
  userId: string;
}

/**
 * Input to the queue composer. `track` is the raw `PhaseGate.track`. `pivoted`
 * is the Epic 40 pivot flag (`isPivotReached`); it selects the post-pivot
 * fast_casual band profile and is `false` when omitted.
 */
export interface StudyQueueRequest {
  identity: StudyQueueIdentity | null;
  track: string | null;
  phase1Passed: boolean;
  limit: number;
  pivoted?: boolean;
}

/**
 * One band-fillable candidate. The composer assigns `skillMode` from the band
 * the candidate was returned in and derives the dimensioned `key`.
 */
export interface StudyCandidate {
  itemType: string;
  itemId: string;
  skillDimension: SkillDimension | null;
  hskLevel: number | null;
  kind: StudyQueueItemKind;
  front: string;
  back: string;
  pinyin?: string | null;
  meaning?: string | null;
  chunkFrame?: FormulaicChunkFrame;
  interleaveGroup?: string | null;
  /** Spoken-frequency rank of the source word (Epic 38 rank priority); absent when unranked. */
  casualSpokenRank?: number | null;
}

/** Candidate pools keyed by the three closed study skill modes. */
export interface StudyBandCandidates {
  listening_speaking: StudyCandidate[];
  reading_recognition: StudyCandidate[];
  writing: StudyCandidate[];
}

/**
 * Learner context handed to the candidate provider (only registered callers).
 * `limit` is intentionally NOT part of this seam: the band allocator applies
 * the queue limit, while the provider must expose the full candidate pools so
 * reachability (AC3) is independent of the requested queue size.
 */
export interface StudyCandidateContext {
  identity: StudyQueueIdentity;
  phase1Passed: boolean;
  /** `false` skips the writing pool (fast_casual never loads handwriting). Default `true`. */
  includeWriting?: boolean;
}

/**
 * Confusable-similar groupings copied from the existing phonetic-cluster and
 * character-homophone data through this module's repository (no cross-module
 * internals). Keys are character glyphs; values are the group identifiers the
 * candidate provider prefixes (`phonetic:pc_0001`, `homophone:hao:3`).
 */
export interface StudyConfusableGrouping {
  /** Glyph → phonetic cluster id (first cluster when a glyph is in several). */
  phoneticClusterByGlyph: Record<string, string>;
  /** Glyph → `pinyin:tone` homophone reading key (groups of size > 1 only). */
  homophoneGroupByGlyph: Record<string, string>;
}

/**
 * Candidate source seam the composer depends on. Story 35-5 ships the simple
 * HSK 1–2 word + character source; Story 35-6 fills the pools with recognition
 * reachability, the strict writing subset and ordered grammar patterns;
 * Story 35-7 adds PS-02 audio suppression (audio_intro candidates gated by the
 * shared `isMastered` predicate) and confusable interleave group keys.
 */
export interface StudyCandidateProvider {
  loadCandidates(context: StudyCandidateContext): Promise<StudyBandCandidates>;
}

/** DI token for the candidate provider seam. */
export const STUDY_CANDIDATE_PROVIDER = "STUDY_CANDIDATE_PROVIDER" as const;

/** The learner's PhaseGate fields the composer reads. */
export interface StudyLearnerProfile {
  track: string | null;
  phase1Passed: boolean;
}

/** Word projection the candidate source needs; `hskLevel` is the min HSK 1–2 tag. */
export interface StudyWordRow {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
  hskLevel: number | null;
  /** Spoken-frequency rank; present only when the word is ranked. */
  casualSpokenRank?: number;
}

/** Character projection for the writing band. */
export interface StudyCharacterRow {
  id: string;
  glyph: string;
  definition: string | null;
  hskLevel: number | null;
  readings: unknown;
}

/** Grammar pattern projection for the reading band (HSK 1–2, ordered). */
export interface StudyGrammarRow {
  /** Business key `gr_XXXX` (never the internal uuid PK). */
  contentId: string;
  name: string;
  structure: string;
  explanation: string;
  hskLevel: number | null;
  sortOrder: number;
}

/**
 * Learner SRS row projection used for recognition selection. Field names mirror
 * the Prisma `SrsCardState` columns so `getStudiedSet`/`isMastered` accept the
 * rows directly. `skillDimension: null` is a legacy row — it is NOT a
 * `digital_recognition` study record, so the word stays unstudied there.
 */
export interface StudySrsRow {
  itemType: string;
  itemId: string;
  skillDimension: string | null;
  studyCount: number;
  stabilityDays: number;
  productionSuccessCount: number;
  productionSessionCount: number;
}

export type {
  FormulaicChunkFrame,
  LearningTrack,
  SkillDimension,
  StudyQueueBand,
  StudyQueueBlock,
  StudyQueueItem,
  StudyQueueItemKind,
  StudyQueueResponse,
  StudySkillMode,
};
