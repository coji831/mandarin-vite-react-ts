/**
 * @file apps/backend/src/modules/pivot/services/pivotStatus.ts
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
 *
 * The response shape (`PivotStatusResponse`, `PivotReadiness`) lives in
 * `@mandarin/shared-types`; this service produces it.
 */

import type { PivotReadiness, PivotStatusResponse } from "@mandarin/shared-types";
import {
  countMasteredSpoken,
  isPivotReached as isPivotReachedPredicate,
  toSpokenMasteryRow,
  type PivotTrack,
  type SpokenMasteryRow,
} from "./pivotPredicate.js";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";
import { PivotRepository } from "../repositories/PivotRepository.js";
import type {
  ReaderTokensOpenedPayload,
  TypingCandidateWrongPayload,
} from "@mandarin/shared-types";
import { ActivityService } from "../../activity/index.js";
import type { ReleaseFlagEvaluator } from "../../release-flags/index.js";

/** Trailing window for the readiness diagnostic, in days (Epic 40 BR pre-answer). */
export const READINESS_WINDOW_DAYS = 7;

/** The release flag that gates the pivot status read and the acknowledgment write (Epic 48 / 48-4). */
export const PIVOT_RELEASE_FLAG_KEY = "month4_pivot_enabled";

/** The one evaluator method the status read needs; injected, never constructed here. */
export type PivotReleaseFlags = Pick<ReleaseFlagEvaluator, "isEnabled">;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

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
  /** Word tokens in the passages opened at or after `since`. */
  sumReaderTokensSince(userId: string, since: Date): Promise<number>;
  /** The Pinyin syllable of each wrong typing candidate at or after `since`. */
  listWrongCandidatesSince(userId: string, since: Date): Promise<WrongCandidate[]>;
  /** Clock for the readiness window only; the pivot never reads it. */
  now(): Date;
}

/** Narrow a stored track string to the closed `PivotTrack` set; anything else is `null`. */
export function toPivotTrack(value: string | null | undefined): PivotTrack | null {
  return value === "fast_casual" || value === "standard_hsk" ? value : null;
}

export class PivotStatusService {
  constructor(
    private readonly ports: PivotStatusPorts,
    private readonly releaseFlags: PivotReleaseFlags,
  ) {}

  /**
   * The status a request is served (Epic 48 / Story 48-4). `month4_pivot_enabled` OFF answers the
   * empty pre-pivot body a guest gets, never the learner's own status, and reads no learner row.
   * The flag is evaluated for the signed-in userId, or for a null userId when the request is a guest.
   */
  async getStatusForRequest(userId: string | null | undefined): Promise<PivotStatusResponse> {
    const enabled = await this.releaseFlags.isEnabled(PIVOT_RELEASE_FLAG_KEY, {
      userId: userId ?? null,
    });
    return this.getStatus(enabled ? userId : undefined);
  }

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

    const tokensOpened = await this.ports.sumReaderTokensSince(userId, since);
    const wrongCandidates = await this.ports.listWrongCandidatesSince(userId, since);

    const readiness: PivotReadiness = {
      dependencyRatio: computeDependencyRatio(revealTaps, tokensOpened),
      homophoneClusters: countHomophoneClusters(wrongCandidates),
    };

    return {
      pivoted: eligible && gate.acknowledged,
      eligible,
      acknowledged: gate.acknowledged,
      track: gate.track,
      masteredSpoken,
      threshold,
      readiness,
    };
  }
}

/**
 * Build the status service over the pivot repository and the activity writer's read path.
 * Registered once by the pivot module; the progression, readers and study modules consume
 * that single instance through the pivot barrel.
 */
export function createPivotStatusService(deps: {
  pivotRepository: Pick<PivotRepository, "findPhaseGateByUser" | "findAudioSpokenWordEvidence">;
  activityService: Pick<ActivityService, "countRevealTapsSince" | "listEventsSince">;
  releaseFlags: PivotReleaseFlags;
  now?: () => Date;
}): PivotStatusService {
  return new PivotStatusService(
    {
      findGate: async (userId) => {
        const gate = await deps.pivotRepository.findPhaseGateByUser(userId);
        return {
          track: toPivotTrack(gate?.track ?? null),
          acknowledged: gate?.pivotPreviewAcknowledgedAt != null,
        };
      },
      findSpokenRows: async (userId) =>
        (await deps.pivotRepository.findAudioSpokenWordEvidence(userId)).map(toSpokenMasteryRow),
      countRevealTapsSince: (userId, since) =>
        deps.activityService.countRevealTapsSince(userId, since),
      sumReaderTokensSince: async (userId, since) =>
        (await deps.activityService.listEventsSince(userId, "reader_tokens_opened", since)).reduce(
          (total, event) => total + (event.payload as ReaderTokensOpenedPayload).tokenCount,
          0,
        ),
      listWrongCandidatesSince: async (userId, since) =>
        (await deps.activityService.listEventsSince(userId, "typing_candidate_wrong", since)).map(
          (event) => ({ syllable: (event.payload as TypingCandidateWrongPayload).syllable }),
        ),
      now: deps.now ?? (() => new Date()),
    },
    deps.releaseFlags,
  );
}
