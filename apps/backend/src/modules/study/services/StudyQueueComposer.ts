/**
 * @file apps/backend/src/modules/study/services/StudyQueueComposer.ts
 * @description Closed-track study queue composer (Epic 35 / Story 35-5, D5;
 * grammar band selection from Story 35-6, AC4).
 *
 * The composer is CLOSED over the two learning tracks through one
 * `switch (request.track)`:
 *   - `standard_hsk` → load band candidates through the provider seam and run
 *     the band allocator (which is also the AC5 anti-passive-grind rebalancer);
 *   - `fast_casual` → `activeTrack: "fast_casual"`, empty bands/blocks,
 *     `degraded: false`;
 *   - `null` (no track chosen) → `activeTrack: null`, empty.
 *
 * Guests (`identity === null`) never reach a repository or the candidate
 * provider — they receive `activeTrack: null` with empty bands/blocks (no SRS,
 * no fabrication).
 *
 * Reading band (AC4): grammar patterns are queue-level `itemType: "grammar"`
 * items that enter the reading band only when `PhaseGate.phase1Passed === true`,
 * in their `(hskLevel, sortOrder)` order, capped at 1/3 of the band. Grammar is
 * NOT an SRS item type and never counts toward the reading band's word
 * capacity, so the allocator's band allocation is unchanged.
 */
import { LEARNING_TRACKS, STUDY_BAND_BOUNDS } from "@mandarin/shared-constants";
import type {
  LearningTrack,
  StudyQueueBlock,
  StudyQueueItem,
  StudyQueueResponse,
  StudySkillMode,
} from "@mandarin/shared-types";
import { allocateBands, STUDY_BAND_ORDER } from "./band-allocator.js";
import type { StudyCandidate, StudyCandidateProvider, StudyQueueRequest } from "../types/index.js";

/** Build the wire `skillWeights` map from the shared band bounds. */
function buildSkillWeights(): Record<StudySkillMode, { min: number; max: number }> {
  return {
    listening_speaking: {
      min: STUDY_BAND_BOUNDS.listening_speaking.min,
      max: STUDY_BAND_BOUNDS.listening_speaking.max,
    },
    reading_recognition: {
      min: STUDY_BAND_BOUNDS.reading_recognition.min,
      max: STUDY_BAND_BOUNDS.reading_recognition.max,
    },
    writing: {
      min: STUDY_BAND_BOUNDS.writing.min,
      max: STUDY_BAND_BOUNDS.writing.max,
    },
  };
}

/** `${itemType}:${itemId}` or `${itemType}:${itemId}:${skillDimension}`. */
export function studyQueueItemKey(
  itemType: string,
  itemId: string,
  skillDimension: string | null,
): string {
  return skillDimension === null
    ? `${itemType}:${itemId}`
    : `${itemType}:${itemId}:${skillDimension}`;
}

/** Queue-level grammar item type (NOT an `SRS_ITEM_TYPES` member). */
const GRAMMAR_ITEM_TYPE = "grammar";

/** Maximum grammar patterns in a reading band of `bandSize` items (1/3 cap). */
export function grammarCapForBand(bandSize: number): number {
  return Math.floor(Math.max(0, bandSize) / 3);
}

/**
 * Select the reading band items for `bandSize` seats.
 *
 * Grammar patterns enter only when Phase 1 has passed, ordered `hskLevel asc`
 * (stable on the provider's `(hskLevel, sortOrder)` order) and capped at 1/3
 * of the band. Words fill the remaining seats. Without Phase 1, grammar
 * candidates are ignored entirely.
 */
export function selectReadingBandCandidates(
  candidates: readonly StudyCandidate[],
  bandSize: number,
  grammarAllowed: boolean,
): StudyCandidate[] {
  if (bandSize <= 0) return [];

  const words = candidates.filter((candidate) => candidate.itemType !== GRAMMAR_ITEM_TYPE);
  if (!grammarAllowed) {
    return words.slice(0, bandSize);
  }

  // Stable sort by hskLevel keeps sortOrder within a level (repository order).
  const grammar = candidates
    .filter((candidate) => candidate.itemType === GRAMMAR_ITEM_TYPE)
    .slice()
    .sort(
      (a, b) => (a.hskLevel ?? Number.POSITIVE_INFINITY) - (b.hskLevel ?? Number.POSITIVE_INFINITY),
    );

  const grammarSelected = grammar.slice(0, grammarCapForBand(bandSize));
  const wordSelected = words.slice(0, Math.max(0, bandSize - grammarSelected.length));
  return [...wordSelected, ...grammarSelected];
}

function toQueueItem(candidate: StudyCandidate, skillMode: StudySkillMode): StudyQueueItem {
  return {
    key: studyQueueItemKey(candidate.itemType, candidate.itemId, candidate.skillDimension),
    itemType: candidate.itemType,
    itemId: candidate.itemId,
    skillDimension: candidate.skillDimension,
    skillMode,
    kind: candidate.kind,
    hskLevel: candidate.hskLevel,
    front: candidate.front,
    back: candidate.back,
    ...(candidate.pinyin !== undefined ? { pinyin: candidate.pinyin } : {}),
    ...(candidate.meaning !== undefined ? { meaning: candidate.meaning } : {}),
    ...(candidate.chunkFrame !== undefined ? { chunkFrame: candidate.chunkFrame } : {}),
    ...(candidate.interleaveGroup !== undefined
      ? { interleaveGroup: candidate.interleaveGroup }
      : {}),
  };
}

export class StudyQueueComposer {
  constructor(private readonly candidateProvider: StudyCandidateProvider) {}

  async compose(request: StudyQueueRequest): Promise<StudyQueueResponse> {
    // Guest with a valid gate token: no SRS, no fabrication, activeTrack null.
    if (request.identity === null) {
      return this.emptyResponse(null);
    }

    switch (request.track) {
      case LEARNING_TRACKS.STANDARD_HSK:
        return this.composeStandardHsk(request);
      case LEARNING_TRACKS.FAST_CASUAL:
        return this.emptyResponse(LEARNING_TRACKS.FAST_CASUAL);
      default:
        return this.emptyResponse(null);
    }
  }

  private async composeStandardHsk(request: StudyQueueRequest): Promise<StudyQueueResponse> {
    const identity = request.identity;
    if (identity === null) {
      return this.emptyResponse(null);
    }

    const candidates = await this.candidateProvider.loadCandidates({
      identity,
      phase1Passed: request.phase1Passed,
    });

    // Grammar items are a topping on the reading band, never capacity: the
    // reading band's available count is words only, so allocation is unchanged.
    const readingWordCount = candidates.reading_recognition.filter(
      (candidate) => candidate.itemType !== GRAMMAR_ITEM_TYPE,
    ).length;

    const allocation = allocateBands(request.limit, {
      listening_speaking: candidates.listening_speaking.length,
      reading_recognition: readingWordCount,
      writing: candidates.writing.length,
    });

    const blocks: StudyQueueBlock[] = STUDY_BAND_ORDER.map((skillMode) => {
      const count = allocation.counts[skillMode];
      const selected =
        skillMode === "reading_recognition"
          ? selectReadingBandCandidates(
              candidates.reading_recognition,
              count,
              request.phase1Passed === true,
            )
          : candidates[skillMode].slice(0, count);
      return {
        skillMode,
        lane: "review",
        items: selected.map((candidate) => toQueueItem(candidate, skillMode)),
      };
    });

    return {
      activeTrack: LEARNING_TRACKS.STANDARD_HSK,
      skillWeights: buildSkillWeights(),
      bands: allocation.bands,
      blocks,
      degraded: allocation.degraded,
    };
  }

  private emptyResponse(activeTrack: LearningTrack | null): StudyQueueResponse {
    return {
      activeTrack,
      skillWeights: buildSkillWeights(),
      bands: [],
      blocks: [],
      degraded: false,
    };
  }
}
