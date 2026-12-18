/**
 * @file apps/backend/src/modules/ai/repositories/ai-call-log.repository.ts
 * @description Prisma data access for the append-only `AICallLog` ledger
 *   (Epic 34 / Story 34-3). The ONLY production file that touches the
 *   `prisma.aICallLog` delegate or issues `AICallLog` partition DDL — asserted
 *   statically by `__tests__/ai-call-log-sole-writer.test.ts`.
 *
 *   The server-time anchor is the database `createdAt` default: the insert
 *   never sends `createdAt` (the writer pre-generates `id`; `createdAt` comes
 *   back from the row). Partition identifiers derive only from validated
 *   integer year/month values.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import { partitionNameFor } from "../partition-naming.js";
import type { AICallLogHandle, AICallLogInsert } from "../types/ai-call-log.js";

const AI_CALL_LOG_TABLE = "AICallLog";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export class AICallLogRepository {
  /** Insert one validated row; `createdAt` is left to the DB default. */
  async insert(entry: AICallLogInsert): Promise<AICallLogHandle> {
    const row = await prisma.aICallLog.create({
      data: {
        id: entry.id,
        userId: entry.userId,
        guestKey: entry.guestKey,
        surface: entry.surface,
        task: entry.task,
        provider: entry.provider,
        model: entry.model,
        promptId: entry.promptId,
        promptVersion: entry.promptVersion,
        inputTokens: entry.inputTokens,
        outputTokens: entry.outputTokens,
        latencyMs: entry.latencyMs,
        schemaValid: entry.schemaValid,
        fallback: entry.fallback,
        ok: entry.ok,
        errorCode: entry.errorCode,
        costMicros: entry.costMicros,
        attempts: entry.attempts,
        promptText: entry.promptText,
        responseText: entry.responseText,
        requestId: entry.requestId,
      },
      select: { id: true, createdAt: true },
    });

    return { id: row.id, createdAt: row.createdAt.toISOString() };
  }

  /**
   * Idempotently create the monthly partition covering `monthStart` (UTC
   * year/month). Bounds are derived from integer year/month values only.
   */
  async ensureMonthPartition(monthStart: Date): Promise<void> {
    if (!(monthStart instanceof Date) || Number.isNaN(monthStart.getTime())) {
      throw new Error("Failed to ensure AICallLog partition: invalid monthStart");
    }

    const year = monthStart.getUTCFullYear();
    const month = monthStart.getUTCMonth() + 1;
    const name = partitionNameFor(year, month);

    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    if (nextYear > 9999) {
      throw new Error(`Failed to ensure AICallLog partition: year overflow for ${name}`);
    }

    const from = `${year}-${pad2(month)}-01 00:00:00`;
    const to = `${nextYear}-${pad2(nextMonth)}-01 00:00:00`;
    const sql =
      `CREATE TABLE IF NOT EXISTS "${name}" PARTITION OF "${AI_CALL_LOG_TABLE}" ` +
      `FOR VALUES FROM ('${from}') TO ('${to}')`;

    await prisma.$executeRawUnsafe(sql);
  }
}
