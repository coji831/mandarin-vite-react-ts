/**
 * @file apps/backend/src/modules/pivot/services/PivotLearnerStateReader.ts
 * @description Epic 47 / Story 47-12: read-only learner-state adapter for the admin KPI report.
 *
 * Lists every Fast Casual learner with the two pivot inputs the KPI metrics read: the mastered
 * `audio_spoken` count (`countMasteredSpoken`, the same predicate the learner status uses) and the
 * clean-hanzi preview acknowledgment time. Two reads, no write path, no event type, and no PII: the
 * result carries the user id and the pivot state only.
 */
import type { PivotRepository } from "../repositories/PivotRepository.js";
import {
  countMasteredSpoken,
  toSpokenMasteryRow,
  type SpokenMasteryRow,
} from "./pivotPredicate.js";

/** Maximum user ids per evidence query, so the `IN` list stays well under the bind-parameter limit. */
export const EVIDENCE_QUERY_CHUNK_SIZE = 5000;

/** One Fast Casual learner's pivot inputs. */
export interface PivotLearnerState {
  userId: string;
  track: "fast_casual";
  /** Mastered `audio_spoken` words for this learner. */
  masteredSpoken: number;
  /** When the learner acknowledged the clean-hanzi preview, or `null` when not acknowledged. */
  pivotAcknowledgedAt: Date | null;
}

/** The two repository reads the adapter composes. `PivotRepository` satisfies it. */
export type PivotLearnerStateRepository = Pick<
  PivotRepository,
  "listFastCasualGateStates" | "listAudioSpokenWordEvidenceForUsers"
>;

export class PivotLearnerStateReader {
  constructor(private readonly repository: PivotLearnerStateRepository) {}

  /** Every Fast Casual learner, in gate-row order. An empty cohort returns `[]`. */
  async listFastCasualLearners(): Promise<PivotLearnerState[]> {
    const gates = await this.repository.listFastCasualGateStates();
    if (gates.length === 0) return [];

    const rowsByUser = new Map<string, SpokenMasteryRow[]>();
    const userIds = gates.map((gate) => gate.userId);
    for (let start = 0; start < userIds.length; start += EVIDENCE_QUERY_CHUNK_SIZE) {
      const chunk = userIds.slice(start, start + EVIDENCE_QUERY_CHUNK_SIZE);
      const evidence = await this.repository.listAudioSpokenWordEvidenceForUsers(chunk);
      for (const row of evidence) {
        const rows = rowsByUser.get(row.userId) ?? [];
        rows.push(toSpokenMasteryRow(row));
        rowsByUser.set(row.userId, rows);
      }
    }

    return gates.map((gate) => ({
      userId: gate.userId,
      track: "fast_casual",
      masteredSpoken: countMasteredSpoken(rowsByUser.get(gate.userId) ?? []),
      pivotAcknowledgedAt: gate.pivotPreviewAcknowledgedAt,
    }));
  }
}
