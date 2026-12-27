/**
 * @file apps/backend/src/modules/session-run/repositories/SessionRunRepository.ts
 * @description Prisma-backed `SessionRunStore` over the `SessionRun` table (Epic 51 / Story 51-9).
 */
import type { SessionRunSnapshot, SessionRunUpdate } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { SessionRunStore } from "../types/session-run.js";

function toSnapshot(row: { itemIndex: number; step: string; updatedAt: Date }): SessionRunSnapshot {
  return { itemIndex: row.itemIndex, step: row.step, updatedAt: row.updatedAt.toISOString() };
}

export class SessionRunRepository implements SessionRunStore {
  async find(userId: string): Promise<SessionRunSnapshot | null> {
    try {
      const row = await prisma.sessionRun.findUnique({
        where: { userId },
        select: { itemIndex: true, step: true, updatedAt: true },
      });
      return row ? toSnapshot(row) : null;
    } catch (error) {
      throw new Error("Failed to load session run", { cause: error });
    }
  }

  async upsert(userId: string, update: SessionRunUpdate): Promise<SessionRunSnapshot> {
    try {
      const row = await prisma.sessionRun.upsert({
        where: { userId },
        create: { userId, itemIndex: update.itemIndex, step: update.step },
        update: { itemIndex: update.itemIndex, step: update.step },
        select: { itemIndex: true, step: true, updatedAt: true },
      });
      return toSnapshot(row);
    } catch (error) {
      throw new Error("Failed to save session run", { cause: error });
    }
  }

  async remove(userId: string): Promise<void> {
    try {
      await prisma.sessionRun.deleteMany({ where: { userId } });
    } catch (error) {
      throw new Error("Failed to clear session run", { cause: error });
    }
  }
}
