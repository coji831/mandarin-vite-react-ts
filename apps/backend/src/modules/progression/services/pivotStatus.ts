/**
 * @file apps/backend/src/modules/progression/services/pivotStatus.ts
 * @description Epic 40 / Story 40-5: the pivot status and its readiness diagnostic.
 *
 * `eligible` is the Story 40-1 predicate (`isPivotReached`) fed by the learner's
 * PhaseGate track and the mastered `audio_spoken` count (`isMastered` through
 * `countMasteredSpoken`). `pivoted` is `eligible && acknowledged` (Story 40-6): the
 * pivot is effective only after the learner acknowledges the clean-hanzi preview.
 * No clock enters `pivoted`: a learner whose state is unchanged keeps the same
 * value on any day (AC1).
 *
 * The readiness block is diagnostic only. It never changes `pivoted` and is never a
 * score. Its reveal-tap count reads `pinyin_reveal_logged` from the activity store
 * (Story 40-4) over a trailing window measured from an injected clock.
 */

import {
  countMasteredSpoken,
  isPivotReached as isPivotReachedPredicate,
  type PivotTrack,
  type SpokenMasteryRow,
} from "./pivotPredicate.js";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import { ProgressionRepository } from "../repositories/ProgressionRepository.js";
import { ReadersRepository } from "../../readers/repositories/ReadersRepository.js";
import { ActivityService } from "../../activity/services/ActivityService.js";

/** Trailing window for the readiness diagnostic, in days (Epic 40 BR pre-answer). */
export const READINESS_WINDOW_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Readiness block of `GET /v1/progression/pivot-status`. Diagnostic, never a score. */
export interface PivotReadiness {
  /** Trailing-7-day reveal taps / reader tokens opened; `null` when the denominator is 0. */
  dependencyRatio: number | null;
  /** Trailing-7-day wrong IME candidates grouped by Pinyin syllable, counted as clusters. */
  homophoneClusters: number;
}

/**
 * Response body of `GET /v1/progression/pivot-status`.
 * `pivoted` is `eligible && acknowledged`: the status means "effective now". `eligible` is the
 * predicate alone (track and mastered count); `acknowledged` is the learner's preview acknowledgment
 * (Epic 40 / Story 40-6). The reader and the band profile read `pivoted` only.
 */
export interface PivotStatusResponse {
  pivoted: boolean;
  eligible: boolean;
  acknowledged: boolean;
  track: PivotTrack | null;
  masteredSpoken: number;
  threshold: number;
  readiness: PivotReadiness;
}

/** One wrong typing candidate, keyed by the Pinyin syllable it was typed against. */
export interface WrongCandidate {
  syllable: string;
}

/**
 * Dependency ratio: reveal taps over reader tokens opened. A zero (or unknown)
 * denominator is `null`, rendered as the empty state, never `0`.
 */
export function computeDependencyRatio(
  revealTaps: number,
  readerTokensOpened: number | null,
): number | null {
  if (readerTokensOpened === null || readerTokensOpened <= 0) return null;
  return revealTaps / readerTokensOpened;
}

/** Homophone clusters: the number of distinct Pinyin syllables among wrong candidates. */
export function countHomophoneClusters(candidates: readonly WrongCandidate[]): number {
  return new Set(candidates.map((candidate) => candidate.syllable)).size;
}

/** The PhaseGate fields the pivot reads: the track and the preview acknowledgment. */
export interface PivotGate {
  /** The learner's track, or `null` when no PhaseGate or no track exists. */
  track: PivotTrack | null;
  /** True when the learner has acknowledged the clean-hanzi preview (Story 40-6). */
  acknowledged: boolean;
}

/** Ports the status reads through. Each one is a plain read; none writes. */
export interface PivotStatusPorts {
  /** The learner's PhaseGate pivot fields; a missing PhaseGate reads as no track, unacknowledged. */
  findGate(userId: string): Promise<PivotGate>;
  /** The learner's `audio_spoken` SRS rows; the caller applies `isMastered`. */
  findSpokenRows(userId: string): Promise<SpokenMasteryRow[]>;
  /** Count of `pinyin_reveal_logged` events created at or after `since`. */
  countRevealTapsSince(userId: string, since: Date): Promise<number>;
  /** Clock for the readiness window only; the pivot never reads it. */
  now(): Date;
}

/** Narrow a stored track string to the closed `PivotTrack` set; anything else is `null`. */
export function toPivotTrack(value: string | null | undefined): PivotTrack | null {
  return value === "fast_casual" || value === "standard_hsk" ? value : null;
}

export class PivotStatusService {
  constructor(private readonly ports: PivotStatusPorts) {}

  /**
   * The effective pivot flag (`eligible && acknowledged`), for callers that do not need
   * readiness (readers, study queue). Eligibility alone never switches the reader: the
   * learner must acknowledge the preview first (Epic 40 / Story 40-6).
   */
  async isPivotReached(userId: string | null | undefined): Promise<boolean> {
    if (!userId) return false;
    const gate = await this.ports.findGate(userId);
    const masteredSpoken = countMasteredSpoken(await this.ports.findSpokenRows(userId));
    const eligible = isPivotReachedPredicate({ track: gate.track, masteredSpoken });
    return eligible && gate.acknowledged;
  }

  /** The full status: pivot inputs, the threshold and the readiness diagnostic. */
  async getStatus(userId: string | null | undefined): Promise<PivotStatusResponse> {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    if (!userId) {
      return {
        pivoted: false,
        eligible: false,
        acknowledged: false,
        track: null,
        masteredSpoken: 0,
        threshold,
        readiness: { dependencyRatio: null, homophoneClusters: 0 },
      };
    }

    const gate = await this.ports.findGate(userId);
    const masteredSpoken = countMasteredSpoken(await this.ports.findSpokenRows(userId));
    const eligible = isPivotReachedPredicate({ track: gate.track, masteredSpoken });

    const since = new Date(this.ports.now().getTime() - READINESS_WINDOW_DAYS * MS_PER_DAY);
    const revealTaps = await this.ports.countRevealTapsSince(userId, since);

    return {
      pivoted: eligible && gate.acknowledged,
      eligible,
      acknowledged: gate.acknowledged,
      track: gate.track,
      masteredSpoken,
      threshold,
      readiness: {
        // The reader-token-open count is not recorded anywhere yet, so the denominator is
        // unknown and the ratio stays in its empty state. See the Story 40-5 limitations.
        dependencyRatio: computeDependencyRatio(revealTaps, null),
        // Wrong IME candidates are not recorded per attempt yet, so no clusters are counted.
        homophoneClusters: countHomophoneClusters([]),
      },
    };
  }
}

/**
 * Build the status service over the real repositories and the activity writer's read path.
 * Shared by the progression and study modules and the readers pivot signal, each of which
 * constructs its own instance (the repositories are stateless).
 */
export function createPivotStatusService(deps: {
  progressionRepository: Pick<ProgressionRepository, "findPhaseGateByUser">;
  readersRepository: Pick<ReadersRepository, "findAudioSpokenWordEvidence">;
  activityService: Pick<ActivityService, "countRevealTapsSince">;
  now?: () => Date;
}): PivotStatusService {
  return new PivotStatusService({
    findGate: async (userId) => {
      const gate = await deps.progressionRepository.findPhaseGateByUser(userId);
      return {
        track: toPivotTrack(gate?.track ?? null),
        acknowledged: gate?.pivotPreviewAcknowledgedAt != null,
      };
    },
    findSpokenRows: async (userId) =>
      (await deps.readersRepository.findAudioSpokenWordEvidence(userId)).map((row) => ({
        skillDimension: row.skillDimension ?? null,
        stabilityDays: row.stabilityDays ?? null,
        productionSuccessCount: row.productionSuccessCount ?? 0,
        productionSessionCount: row.productionSessionCount ?? 0,
      })),
    countRevealTapsSince: (userId, since) =>
      deps.activityService.countRevealTapsSince(userId, since),
    now: deps.now ?? (() => new Date()),
  });
}
