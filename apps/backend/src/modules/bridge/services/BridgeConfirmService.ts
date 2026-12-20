/**
 * @file apps/backend/src/modules/bridge/services/BridgeConfirmService.ts
 * @description Epic 41 / Story 41-4: the idempotent bridge confirm transaction.
 *
 * One confirm, in one database transaction, writes:
 *   - the track change, through `LearnerTrackService.setTrack(userId, "standard_hsk", "bridge")`
 *     with the transaction client (Epic 30 seam; history row appended with source `bridge`);
 *   - exactly one `PathTransitionEvent`;
 *   - the `BridgeQueueItem` rows from `buildGapQueue`.
 *
 * Idempotency (AC10, F-08): the `Idempotency-Key` is not a column in the Story 41-1 schema, so it
 * is mapped deterministically to the `transition_id` primary key (`bridgeTransitionIdFor`). A
 * replay with the same key finds the stored transition by that id and writes nothing. Two
 * concurrent first requests race on the same primary key; the loser's unique violation rolls its
 * transaction back and it re-reads the winner's transition.
 */
import { createHash } from "node:crypto";
import { LEARNING_TRACKS, TRACK_SOURCES } from "@mandarin/shared-constants";
import type { LearnerTrackService } from "../../progression/services/LearnerTrackService.js";
import type { BridgeRepository, StoredBridgeTransition } from "../repositories/BridgeRepository.js";
import { computeCarryover, type CarryoverUniverse } from "./carryoverCalculator.js";
import { scheduleGapQueue } from "./bridgeSchedule.js";
import { BRIDGE_DAILY_CAP, buildGapQueue } from "./gapQueueBuilder.js";

/** The HSK level a bridge transition targets (Epic 41 scope: HSK 1-2 gap queue). */
export const BRIDGE_TARGET_HSK_LEVEL = 2;

/** Thrown when the learner is not on the Fast Casual track, so there is nothing to bridge from. */
export class BridgeNotFastCasualError extends Error {
  constructor() {
    super("Failed to confirm bridge transition: learner is not on the fast_casual track");
    this.name = "BridgeNotFastCasualError";
  }
}

/**
 * Deterministic transition id for one (user, Idempotency-Key) pair: a name-based UUID (version 5
 * layout over SHA-1). The JSON tuple keeps the input unambiguous across user ids and keys.
 */
export function bridgeTransitionIdFor(userId: string, idempotencyKey: string): string {
  const digest = createHash("sha1")
    .update(JSON.stringify(["bridge-confirm", userId, idempotencyKey]))
    .digest();
  const bytes = Buffer.from(digest.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join("-");
}

/** The confirmed transition as the API returns it. */
export interface BridgeTransitionDto {
  readonly transitionId: string;
  readonly fromTrack: string;
  readonly toTrack: string;
  readonly targetHskLevel: number;
  readonly carriedAudioCount: number;
  readonly carriedRecognitionCount: number;
  readonly dailyBridgeCap: number;
  readonly queueItemCount: number;
  readonly confirmedAt: string | null;
}

/** `transition` is `null` for a guest: a guest has no bridge and gets nothing, not a wall. */
export interface BridgeConfirmResult {
  readonly transition: BridgeTransitionDto | null;
  /** True when the key matched a transition that already existed; nothing was written. */
  readonly replayed: boolean;
}

function toDto(stored: StoredBridgeTransition): BridgeTransitionDto {
  const { transition } = stored;
  return {
    transitionId: transition.transition_id,
    fromTrack: transition.from_track,
    toTrack: transition.to_track,
    targetHskLevel: transition.target_hsk_level,
    carriedAudioCount: transition.carried_audio_count,
    carriedRecognitionCount: transition.carried_recognition_count,
    dailyBridgeCap: transition.daily_bridge_cap,
    queueItemCount: stored.queueItemCount,
    confirmedAt: transition.confirmed_at ? transition.confirmed_at.toISOString() : null,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2002";
}

export class BridgeConfirmService {
  constructor(
    private readonly repository: BridgeRepository,
    private readonly learnerTrackService: LearnerTrackService,
  ) {}

  /**
   * Confirm the Fast Casual to Standard HSK switch for one learner, once per `idempotencyKey`.
   *
   * @throws {BridgeNotFastCasualError} when the learner's current track is not `fast_casual`
   *   (a replay of an already-confirmed key is returned before this check).
   */
  async confirm(userId: string, idempotencyKey: string): Promise<BridgeConfirmResult> {
    const transitionId = bridgeTransitionIdFor(userId, idempotencyKey);
    const existing = await this.repository.findTransition(transitionId);
    if (existing !== null) return { transition: toDto(existing), replayed: true };

    const [rows, catalog] = await Promise.all([
      this.repository.listLearnerRows(userId),
      this.repository.loadCatalog(),
    ]);
    const { hsk12Characters, hsk12Words, grammarPatterns } = catalog;
    const universe: CarryoverUniverse = {
      tier_1_recognition: new Set(hsk12Characters.map((c) => `character:${c.itemId}`)),
      tier_2_handwriting: new Set(
        hsk12Characters.filter((c) => c.isHskHandwritingSubset).map((c) => `character:${c.itemId}`),
      ),
      tier_3_grammar: new Set(grammarPatterns.map((p) => `grammar:${p.contentId}`)),
      tier_4_unseen_hsk: new Set(hsk12Words.map((w) => `word:${w.itemId}`)),
    };
    const hsk12Keys = new Set([
      ...hsk12Characters.map((c) => `character:${c.itemId}`),
      ...hsk12Words.map((w) => `word:${w.itemId}`),
    ]);
    const summary = computeCarryover({ rows, hsk12Keys, universe });
    // Story 41-6: the full ordered queue is metered across days (BRIDGE_DAILY_CAP per offset).
    const queue = scheduleGapQueue(
      buildGapQueue({ rows, catalog, cap: Number.MAX_SAFE_INTEGER }),
      BRIDGE_DAILY_CAP,
    );

    try {
      return await this.repository.runInTransaction(async (tx) => {
        const fromTrack = await this.repository.readGateTrack(tx, userId);
        if (fromTrack !== LEARNING_TRACKS.FAST_CASUAL) throw new BridgeNotFastCasualError();

        await this.learnerTrackService.setTrack(
          userId,
          LEARNING_TRACKS.STANDARD_HSK,
          TRACK_SOURCES.BRIDGE,
          undefined,
          tx,
        );
        const stored = await this.repository.createTransition(
          tx,
          {
            transitionId,
            userId,
            fromTrack,
            toTrack: LEARNING_TRACKS.STANDARD_HSK,
            targetHskLevel: BRIDGE_TARGET_HSK_LEVEL,
            carriedAudioCount: summary.carriedAudioCount,
            carriedRecognitionCount: summary.carriedRecognitionCount,
            dailyBridgeCap: BRIDGE_DAILY_CAP,
            queue,
          },
          new Date(),
        );
        return { transition: toDto(stored), replayed: false };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const winner = await this.repository.findTransition(transitionId);
        if (winner !== null) return { transition: toDto(winner), replayed: true };
      }
      throw error;
    }
  }
}
