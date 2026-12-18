/**
 * @file apps/backend/src/modules/study/services/StudyQueueComposer.ts
 * @description Closed-track study queue composer (Epic 35 / Story 35-5, D5).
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

    const allocation = allocateBands(request.limit, {
      listening_speaking: candidates.listening_speaking.length,
      reading_recognition: candidates.reading_recognition.length,
      writing: candidates.writing.length,
    });

    const blocks: StudyQueueBlock[] = STUDY_BAND_ORDER.map((skillMode) => ({
      skillMode,
      lane: "review",
      items: candidates[skillMode]
        .slice(0, allocation.counts[skillMode])
        .map((candidate) => toQueueItem(candidate, skillMode)),
    }));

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
