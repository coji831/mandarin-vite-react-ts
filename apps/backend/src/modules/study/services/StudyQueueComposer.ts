/**
 * @file apps/backend/src/modules/study/services/StudyQueueComposer.ts
 * @description Closed-track study queue composer (Epic 35 / Story 35-5, D5;
 * grammar band selection from Story 35-6, AC4; PS-02 audio suppression,
 * confusable interleaving and chunk frames from Story 35-7, AC10/A28(2)/AC12).
 *
 * The composer is CLOSED over the two learning tracks through one
 * `switch (request.track)`:
 *   - `standard_hsk` → load band candidates through the provider seam and run
 *     the band allocator (which is also the AC5 anti-passive-grind rebalancer);
 *   - `fast_casual` → spoken-first composition (Epic 38 / Story 38-2): the
 *     80/20/0 band profile, `listening_speaking` + `reading_recognition`
 *     blocks only, no grammar, no writing candidates ever loaded, and words
 *     with `casualSpokenRank <= 200` ranked ahead of the rest;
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
 *
 * Story 35-7 additions (no route/schema change):
 *   - listening/speaking band: chunk frames (~20 %, ≥ 1 when band ≥ 3) occupy
 *     seats inside the band; the word seats take one candidate per item key
 *     (audio_intro for unmastered words, word_production for mastered words);
 *   - reading/recognition band: selected candidates are interleaved only
 *     within confusable groups (phonetic cluster / homophone), blocked items
 *     keep their order, and nothing crosses bands.
 */
import {
  FAST_CASUAL_BAND_BOUNDS,
  FAST_CASUAL_POST_PIVOT_BAND_BOUNDS,
  FAST_CASUAL_RESPONSE_WINDOW_MS,
  LEARNING_TRACKS,
  STUDY_BAND_BOUNDS,
} from "@mandarin/shared-constants";
import type {
  LearningTrack,
  StudyQueueBlock,
  StudyQueueItem,
  StudyQueueResponse,
  StudySkillMode,
} from "@mandarin/shared-types";
import {
  allocateBands,
  FAST_CASUAL_BAND_PROFILE,
  FAST_CASUAL_POST_PIVOT_BAND_PROFILE,
  STUDY_BAND_ORDER,
} from "./band-allocator.js";
import { buildChunkFrameCandidates, chunkFrameCountForBand } from "./chunk-frame-emitter.js";
import { interleaveConfusableCandidates } from "./confusable-interleaving.js";
import type { StudyCandidate, StudyCandidateProvider, StudyQueueRequest } from "../types/index.js";

type SkillBounds = Record<StudySkillMode, { min: number; max: number }>;

/** Build the wire `skillWeights` map from a shared band-bounds table. */
function buildSkillWeights(bounds: SkillBounds = STUDY_BAND_BOUNDS): SkillBounds {
  return {
    listening_speaking: {
      min: bounds.listening_speaking.min,
      max: bounds.listening_speaking.max,
    },
    reading_recognition: {
      min: bounds.reading_recognition.min,
      max: bounds.reading_recognition.max,
    },
    writing: {
      min: bounds.writing.min,
      max: bounds.writing.max,
    },
  };
}

/** Words ranked at or below this `casualSpokenRank` are the fast_casual glue-word core. */
export const FAST_CASUAL_PRIORITY_RANK = 200;

/** fast_casual blocks: spoken and recognition only, in band order. */
const FAST_CASUAL_BAND_ORDER: readonly StudySkillMode[] = STUDY_BAND_ORDER.filter(
  (skillMode) => skillMode !== "writing",
);

function isPriorityRanked(candidate: StudyCandidate): boolean {
  return (
    typeof candidate.casualSpokenRank === "number" &&
    candidate.casualSpokenRank <= FAST_CASUAL_PRIORITY_RANK
  );
}

/**
 * Stable partition for fast_casual: words with `casualSpokenRank <= 200` first
 * (rank ascending, ties keep provider order), everyone else after in provider
 * order. Never excludes — every candidate stays reachable.
 */
export function prioritizeSpokenRank(candidates: readonly StudyCandidate[]): StudyCandidate[] {
  const priority = candidates
    .filter(isPriorityRanked)
    .sort((a, b) => (a.casualSpokenRank as number) - (b.casualSpokenRank as number));
  const rest = candidates.filter((candidate) => !isPriorityRanked(candidate));
  return [...priority, ...rest];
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

/** Distinct band keys — audio_intro and word_production share one key per word. */
function countDistinctCandidateKeys(candidates: readonly StudyCandidate[]): number {
  const keys = new Set<string>();
  for (const candidate of candidates) {
    keys.add(studyQueueItemKey(candidate.itemType, candidate.itemId, candidate.skillDimension));
  }
  return keys.size;
}

/**
 * Select the listening/speaking band items for `bandSize` seats.
 *
 * Chunk frames take ~20 % of the band (≥ 1 when the band has ≥ 3 items) and
 * occupy seats inside the band. The remaining seats are filled from the word
 * pool in provider order, one candidate per item key: an unmastered word
 * contributes `audio_intro` (PS-02), a mastered word (whose `audio_intro` was
 * suppressed) contributes its `word_production` prompt. An empty audio_intro
 * pool therefore just falls back to the production prompts, and a short pool
 * only shrinks the band.
 */
export function selectListeningBandCandidates(
  candidates: readonly StudyCandidate[],
  bandSize: number,
): StudyCandidate[] {
  if (bandSize <= 0) return [];

  const chunkCount = chunkFrameCountForBand(bandSize);
  const wordSeats = Math.max(0, bandSize - chunkCount);
  const selectedWords: StudyCandidate[] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    if (selectedWords.length >= wordSeats) break;
    const key = studyQueueItemKey(candidate.itemType, candidate.itemId, candidate.skillDimension);
    if (seen.has(key)) continue;
    seen.add(key);
    selectedWords.push(candidate);
  }

  return [...selectedWords, ...buildChunkFrameCandidates(chunkCount)];
}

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

/**
 * Map a candidate to a queue item. `audioFirst` (fast_casual listening band
 * only, Story 38-6) adds the call-and-response shape; standard_hsk items never
 * carry the optional fields.
 */
function toQueueItem(
  candidate: StudyCandidate,
  skillMode: StudySkillMode,
  audioFirst = false,
): StudyQueueItem {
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
    // Confusable interleaving is scoped to the reading/recognition block only.
    ...(skillMode === "reading_recognition" && candidate.interleaveGroup != null
      ? { interleaveGroup: candidate.interleaveGroup }
      : {}),
    ...(audioFirst
      ? { responseWindowMs: FAST_CASUAL_RESPONSE_WINDOW_MS, replayAllowed: true }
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
        return this.composeFastCasual(request);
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
      listening_speaking: countDistinctCandidateKeys(candidates.listening_speaking),
      reading_recognition: readingWordCount,
      writing: candidates.writing.length,
    });

    const blocks: StudyQueueBlock[] = STUDY_BAND_ORDER.map((skillMode) => {
      const count = allocation.counts[skillMode];
      let selected: StudyCandidate[];
      if (skillMode === "listening_speaking") {
        selected = selectListeningBandCandidates(candidates.listening_speaking, count);
      } else if (skillMode === "reading_recognition") {
        selected = interleaveConfusableCandidates(
          selectReadingBandCandidates(
            candidates.reading_recognition,
            count,
            request.phase1Passed === true,
          ),
        );
      } else {
        selected = candidates.writing.slice(0, count);
      }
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

  private async composeFastCasual(request: StudyQueueRequest): Promise<StudyQueueResponse> {
    const identity = request.identity;
    if (identity === null) {
      return this.emptyResponse(null);
    }

    // Grammar and writing are closed for this track: Phase 1 is not passed on
    // to the provider (no grammar load) and the writing pool is never read.
    const candidates = await this.candidateProvider.loadCandidates({
      identity,
      phase1Passed: false,
      includeWriting: false,
    });

    const listening = prioritizeSpokenRank(candidates.listening_speaking);
    const reading = prioritizeSpokenRank(
      candidates.reading_recognition.filter(
        (candidate) => candidate.itemType !== GRAMMAR_ITEM_TYPE,
      ),
    );

    // The post-pivot profile (Epic 40 / Story 40-2) is selected only when the
    // caller reports the pivot; the pre-pivot 80/20/0 profile is the default.
    const pivoted = request.pivoted === true;
    const profile = pivoted ? FAST_CASUAL_POST_PIVOT_BAND_PROFILE : FAST_CASUAL_BAND_PROFILE;

    // Writing availability is pinned to 0: a short pool shrinks the band and
    // the shortfall is never back-filled into writing.
    const allocation = allocateBands(
      request.limit,
      {
        listening_speaking: countDistinctCandidateKeys(listening),
        reading_recognition: reading.length,
        writing: 0,
      },
      profile,
    );

    const blocks: StudyQueueBlock[] = FAST_CASUAL_BAND_ORDER.map((skillMode) => {
      const count = allocation.counts[skillMode];
      const selected =
        skillMode === "listening_speaking"
          ? selectListeningBandCandidates(listening, count)
          : interleaveConfusableCandidates(selectReadingBandCandidates(reading, count, false));
      return {
        skillMode,
        lane: "review",
        items: selected.map((candidate) =>
          toQueueItem(candidate, skillMode, skillMode === "listening_speaking"),
        ),
      };
    });

    return {
      activeTrack: LEARNING_TRACKS.FAST_CASUAL,
      skillWeights: buildSkillWeights(
        pivoted ? FAST_CASUAL_POST_PIVOT_BAND_BOUNDS : FAST_CASUAL_BAND_BOUNDS,
      ),
      bands: allocation.bands.filter((band) => band.skillMode !== "writing"),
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
