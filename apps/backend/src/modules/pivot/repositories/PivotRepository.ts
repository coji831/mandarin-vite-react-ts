/**
 * @file apps/backend/src/modules/pivot/repositories/PivotRepository.ts
 * @description Read-only data access for the pivot status (Epic 40 / Story 40-5).
 *
 * Owns the two reads the pivot predicate needs: the learner's PhaseGate pivot fields
 * (track + preview acknowledgment) and the `audio_spoken` word SRS evidence. Both are
 * plain reads; the pivot module never writes through this repository. The pivot module
 * owns its reads so it does not import the progression or readers modules.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";

export class PivotRepository {
  /** The learner's PhaseGate row, or `null` when none exists. */
  async findPhaseGateByUser(userId: string): Promise<{
    track: string | null;
    pivotPreviewAcknowledgedAt: Date | null;
  } | null> {
    return prisma.phaseGate.findUnique({
      where: { userId },
      select: { track: true, pivotPreviewAcknowledgedAt: true },
    });
  }

  /**
   * Every Fast Casual learner's PhaseGate pivot fields, for the admin KPI read. A learner with no
   * track is never a Fast Casual learner, so the filter lives in the query.
   */
  async listFastCasualGateStates(): Promise<
    { userId: string; pivotPreviewAcknowledgedAt: Date | null }[]
  > {
    return prisma.phaseGate.findMany({
      where: { track: "fast_casual" },
      select: { userId: true, pivotPreviewAcknowledgedAt: true },
    });
  }

  /**
   * The `audio_spoken` word SRS rows for a set of learners, in one query, for the admin KPI read.
   * An empty list returns `[]` without a query.
   */
  async listAudioSpokenWordEvidenceForUsers(userIds: readonly string[]): Promise<
    {
      userId: string;
      skillDimension: string | null;
      stabilityDays: number | null;
      productionSuccessCount: number | null;
      productionSessionCount: number | null;
    }[]
  > {
    if (userIds.length === 0) return [];
    return prisma.srsCardState.findMany({
      where: {
        userId: { in: [...userIds] },
        itemType: "word",
        skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN,
      },
      select: {
        userId: true,
        skillDimension: true,
        stabilityDays: true,
        productionSuccessCount: true,
        productionSessionCount: true,
      },
    });
  }

  /** The learner's `audio_spoken` word SRS rows, for the mastered-spoken count. */
  async findAudioSpokenWordEvidence(userId: string): Promise<
    {
      skillDimension: string | null;
      stabilityDays: number | null;
      productionSuccessCount: number | null;
      productionSessionCount: number | null;
    }[]
  > {
    return prisma.srsCardState.findMany({
      where: { userId, itemType: "word", skillDimension: SKILL_DIMENSIONS.AUDIO_SPOKEN },
      select: {
        itemId: true,
        skillDimension: true,
        stabilityDays: true,
        productionSuccessCount: true,
        productionSessionCount: true,
      },
    });
  }
}
