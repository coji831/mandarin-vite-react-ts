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
import {
  AI_CALL_LOG_PARTITION_NAME_PATTERN,
  assertValidAICallLogPartitionName,
  partitionNameFor,
} from "../partition-naming.js";
import type {
  AICallLogHandle,
  AICallLogInsert,
  AICallLogOutcomeAggregate,
  AICallLogSurfaceAggregate,
  AIOutcomePatch,
} from "../types/ai-call-log.js";

const AI_CALL_LOG_TABLE = "AICallLog";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function assertValidDate(value: Date, message: string): void {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new Error(message);
  }
}

function toCount(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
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

  /**
   * Update ONLY the outcome columns of one row, addressed by
   * `(id, createdAt)` so the update is partition-pruned (Story 34-9). A
   * scrubbed row is still updatable (no `payloadScrubbed` predicate); payload
   * and token columns are never touched. Returns the affected row count.
   */
  async updateOutcome(
    handle: AICallLogHandle,
    patch: AIOutcomePatch,
    outcomeAt: Date,
  ): Promise<number> {
    if (typeof handle?.id !== "string" || handle.id.length === 0) {
      throw new Error("Failed to update AICallLog outcome: invalid call handle");
    }
    const createdAt = new Date(handle.createdAt);
    assertValidDate(createdAt, "Failed to update AICallLog outcome: invalid call handle");
    assertValidDate(outcomeAt, "Failed to update AICallLog outcome: invalid outcomeAt");

    const sets: string[] = ['"outcome" = $1', '"outcomeAt" = $2'];
    const values: unknown[] = [patch.outcome, outcomeAt];
    const addBoolean = (column: string, value: boolean | undefined): void => {
      if (value === undefined) return;
      values.push(value);
      sets.push(`"${column}" = $${values.length}`);
    };
    addBoolean("retrievalHit", patch.retrievalHit);
    addBoolean("lowConfidence", patch.lowConfidence);
    addBoolean("redirect", patch.redirect);

    values.push(handle.id);
    const idPlaceholder = `$${values.length}`;
    values.push(createdAt);
    const createdAtPlaceholder = `$${values.length}`;

    const sql =
      `UPDATE "${AI_CALL_LOG_TABLE}" SET ${sets.join(", ")} ` +
      `WHERE "id" = ${idPlaceholder} AND "createdAt" = ${createdAtPlaceholder}`;

    const affected = await prisma.$executeRawUnsafe(sql, ...values);
    return typeof affected === "number" ? affected : Number(affected);
  }

  /**
   * Outcome/RAG aggregate over a `createdAt`-bounded window (Story 34-9):
   * total sample, schema-valid count, retrieval-surface hit denominator/numerator
   * and outcome/redirect denominator/numerator. Partition pruning holds via the
   * `createdAt >= $1 AND createdAt <= $2` predicate.
   */
  async aggregateOutcomes(
    from: Date,
    to: Date,
    retrievalSurfaces: readonly string[],
  ): Promise<AICallLogOutcomeAggregate> {
    assertValidDate(from, "Failed to aggregate AICallLog outcomes: invalid from");
    assertValidDate(to, "Failed to aggregate AICallLog outcomes: invalid to");

    const surfaces = retrievalSurfaces.filter(
      (surface): surface is string => typeof surface === "string" && surface.length > 0,
    );
    const surfacePlaceholders = surfaces.map((_, index) => `$${index + 3}`);
    const retrievalPredicate =
      surfaces.length === 0 ? "FALSE" : `"surface" IN (${surfacePlaceholders.join(", ")})`;

    const sql =
      `SELECT ` +
      `COUNT(*)::int AS "sample", ` +
      `COUNT(*) FILTER (WHERE "schemaValid" = true)::int AS "schemaValidCount", ` +
      `COUNT(*) FILTER (WHERE ${retrievalPredicate} AND "retrievalHit" IS NOT NULL)::int AS "retrievalDenominator", ` +
      `COUNT(*) FILTER (WHERE ${retrievalPredicate} AND "retrievalHit" = true)::int AS "retrievalHitCount", ` +
      `COUNT(*) FILTER (WHERE "outcome" IS NOT NULL)::int AS "outcomeDenominator", ` +
      `COUNT(*) FILTER (WHERE "redirect" = true)::int AS "redirectCount" ` +
      `FROM "${AI_CALL_LOG_TABLE}" ` +
      `WHERE "createdAt" >= $1 AND "createdAt" <= $2`;

    const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
      sql,
      from,
      to,
      ...surfaces,
    );
    const row = rows?.[0] ?? {};
    return {
      sample: toCount(row.sample),
      schemaValidCount: toCount(row.schemaValidCount),
      retrievalDenominator: toCount(row.retrievalDenominator),
      retrievalHitCount: toCount(row.retrievalHitCount),
      outcomeDenominator: toCount(row.outcomeDenominator),
      redirectCount: toCount(row.redirectCount),
    };
  }

  /**
   * Cost/usage aggregates grouped by `surface` over a `createdAt`-bounded
   * window (Epic 34 / Story 34-10). Every query is range-bounded so monthly
   * partition pruning holds.
   */
  async aggregateBySurface(from: Date, to: Date): Promise<AICallLogSurfaceAggregate[]> {
    assertValidDate(from, "Failed to aggregate AICallLog by surface: invalid from");
    assertValidDate(to, "Failed to aggregate AICallLog by surface: invalid to");

    const sql =
      `SELECT "surface" AS "surface", ` +
      `COUNT(*)::int AS "calls", ` +
      `COALESCE(SUM("inputTokens"), 0)::int AS "inputTokens", ` +
      `COALESCE(SUM("outputTokens"), 0)::int AS "outputTokens", ` +
      `COALESCE(SUM("costMicros"), 0)::int AS "costMicros", ` +
      `COUNT(*) FILTER (WHERE "fallback" = true)::int AS "fallbackCount", ` +
      `COUNT(*) FILTER (WHERE "schemaValid" = true)::int AS "schemaValidCount", ` +
      `COALESCE(SUM("latencyMs"), 0)::int AS "latencyMsSum" ` +
      `FROM "${AI_CALL_LOG_TABLE}" ` +
      `WHERE "createdAt" >= $1 AND "createdAt" <= $2 ` +
      `GROUP BY "surface" ORDER BY "surface" ASC`;

    const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(sql, from, to);
    return (rows ?? []).map((row) => ({
      surface: typeof row.surface === "string" ? row.surface : String(row.surface ?? ""),
      calls: toCount(row.calls),
      inputTokens: toCount(row.inputTokens),
      outputTokens: toCount(row.outputTokens),
      costMicros: toCount(row.costMicros),
      fallbackCount: toCount(row.fallbackCount),
      schemaValidCount: toCount(row.schemaValidCount),
      latencyMsSum: toCount(row.latencyMsSum),
    }));
  }

  /**
   * List the child partitions of `"AICallLog"` whose names match
   * `AICallLog_YYYY_MM`, sorted by month start ascending (Story 34-11,
   * mirroring Epic 32's `ActivityEventRepository.listMonthPartitions`).
   * Non-matching relations are ignored.
   */
  async listMonthPartitions(): Promise<Array<{ name: string; monthStart: Date }>> {
    const rows = await prisma.$queryRawUnsafe<Array<{ name?: unknown }>>(
      `SELECT child.relname AS name
       FROM pg_inherits
       JOIN pg_class parent ON parent.oid = pg_inherits.inhparent
       JOIN pg_class child ON child.oid = pg_inherits.inhrelid
       JOIN pg_namespace ns ON ns.oid = parent.relnamespace
       WHERE parent.relname = '${AI_CALL_LOG_TABLE}'
         AND ns.nspname = current_schema()
         AND child.relispartition = true`,
    );

    const partitions: Array<{ name: string; monthStart: Date }> = [];
    for (const row of rows ?? []) {
      const name = typeof row?.name === "string" ? row.name : "";
      const match = AI_CALL_LOG_PARTITION_NAME_PATTERN.exec(name);
      if (!match) continue;
      const year = Number.parseInt(match[1], 10);
      const month = Number.parseInt(match[2], 10);
      if (year < 1 || year > 9999 || month < 1 || month > 12) continue;
      partitions.push({ name, monthStart: new Date(Date.UTC(year, month - 1, 1)) });
    }
    return partitions.sort((a, b) => a.monthStart.getTime() - b.monthStart.getTime());
  }

  /**
   * Scrub the free-text payload tier for a whole UTC month range:
   * `promptText`/`responseText` → NULL and `payloadScrubbed = true` for rows
   * not yet scrubbed (idempotent). Returns the affected row count.
   */
  async scrubPayload(from: Date, to: Date): Promise<number> {
    assertValidDate(from, "Failed to scrub AICallLog payload: invalid from");
    assertValidDate(to, "Failed to scrub AICallLog payload: invalid to");

    const affected = await prisma.$executeRawUnsafe(
      `UPDATE "${AI_CALL_LOG_TABLE}" ` +
        `SET "promptText" = NULL, "responseText" = NULL, "payloadScrubbed" = true ` +
        `WHERE "createdAt" >= $1 AND "createdAt" < $2 AND "payloadScrubbed" = false`,
      from,
      to,
    );
    return typeof affected === "number" ? affected : Number(affected);
  }

  /**
   * Drop one validated monthly partition (idempotent). The identifier must
   * match `^AICallLog_(\d{4})_(\d{2})$` with a valid month before any DDL.
   */
  async dropPartition(name: string): Promise<void> {
    assertValidAICallLogPartitionName(name);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "${name}"`);
  }
}
