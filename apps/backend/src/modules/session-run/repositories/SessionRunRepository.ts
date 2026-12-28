/**
 * @file apps/backend/src/modules/session-run/repositories/SessionRunRepository.ts
 * @description Prisma-backed `SessionRunStore` over the `SessionRun` table (Epic 51 / Story 51-9).
 */
import type { Prisma } from "@prisma/client";
import type { SessionRunSnapshot, SessionRunState, SessionRunUpdate } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { SessionRunStore } from "../types/session-run.js";

const ROW = { itemIndex: true, step: true, state: true, updatedAt: true } as const;

function toSnapshot(row: {
  itemIndex: number;
  step: string;
  state: unknown;
  updatedAt: Date;
}): SessionRunSnapshot {
  return {
    itemIndex: row.itemIndex,
    step: row.step,
    // Only the controller writes this column, after validating it.
    state: (row.state as SessionRunState | null) ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class SessionRunRepository implements SessionRunStore {
  async find(userId: string): Promise<SessionRunSnapshot | null> {
    try {
      const row = await prisma.sessionRun.findUnique({
        where: { userId },
        select: ROW,
      });
      return row ? toSnapshot(row) : null;
    } catch (error) {
      throw new Error("Failed to load session run", { cause: error });
    }
  }

  async upsert(userId: string, update: SessionRunUpdate): Promise<SessionRunSnapshot> {
    try {
      const data = {
        itemIndex: update.itemIndex,
        step: update.step,
        state: update.state as unknown as Prisma.InputJsonValue,
      };
      const row = await prisma.sessionRun.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
        select: ROW,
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
