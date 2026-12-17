/**
 * @file apps/backend/src/modules/tone-gate/repositories/ToneGateRepository.ts
 * @description Prisma data access for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Reads the 20 inert `ToneGateDrill` rows seeded from
 * `content/seed/phase2/tone-gate-drills.json`. No scoring, pass or threshold
 * fields exist on the model — per-drill scoring belongs to Epic 31.
 */

import type { ToneGateDrill } from "@prisma/client";
import { prisma } from "../../../shared/infrastructure/database/client.js";

export class ToneGateRepository {
  /** Return all drills in stable id order ("gate-01" … "gate-20"). */
  async findAllDrills(): Promise<ToneGateDrill[]> {
    return prisma.toneGateDrill.findMany({
      orderBy: { id: "asc" },
    });
  }

  /**
   * Mark the learner's gate as passed (Story 31-4). The ONLY production write
   * to `PhaseGate.toneGatePassed` / `toneGatePassedAt` — called server-side by
   * `ToneGateOrchestrator` after a threshold-meeting gate attempt.
   */
  async markToneGatePassed(userId: string, passedAt: Date): Promise<void> {
    await prisma.phaseGate.upsert({
      where: { userId },
      update: { toneGatePassed: true, toneGatePassedAt: passedAt },
      create: { userId, toneGatePassed: true, toneGatePassedAt: passedAt },
    });
  }
}
