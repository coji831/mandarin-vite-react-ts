/**
 * @file apps/backend/src/shared/infrastructure/repositories/ToneGatePassRepository.ts
 * @description Shared infrastructure read for the server-side tone-gate pass
 * (Epic 29 / Story 29-4).
 *
 * Lives in shared repositories (like `WordRepository`) because both the shell
 * guard (`RequireToneGateGuard`) and the tone-gate module's status endpoint
 * read the same `PhaseGate.toneGatePassed` column; keeping it in infrastructure
 * avoids a guard ↔ module circular dependency while preserving the repository
 * abstraction (no Prisma in guards or services).
 */

import { prisma } from "../database/client.js";

export class ToneGatePassRepository {
  /** True only when the learner's `PhaseGate.toneGatePassed` is exactly `true`. */
  async isToneGatePassed(userId: string): Promise<boolean> {
    const gate = await prisma.phaseGate.findUnique({
      where: { userId },
      select: { toneGatePassed: true },
    });
    return gate?.toneGatePassed === true;
  }
}
