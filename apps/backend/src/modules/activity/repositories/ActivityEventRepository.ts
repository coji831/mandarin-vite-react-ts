/**
 * @file apps/backend/src/modules/activity/repositories/ActivityEventRepository.ts
 * @description Prisma data access for the append-only `ActivityEvent` log
 *   (Epic 32 / Stories 32-3, 32-4). The ONLY production file that touches the
 *   ActivityEvent delegate or issues partition DDL/DML — asserted statically by
 *   `__tests__/activity-event-writer.test.ts`. Services never call Prisma
 *   directly; `ActivityService` is the single public write entry.
 *
 *   The server-time anchor is the database `createdAt` default: this repository
 *   never sends `createdAt` on the insert (`data` carries only `type`,
 *   `userId`, `payload`). The created row's `createdAt` is mapped back as an
 *   ISO-8601 string in `ActivityEventRecord`.
 *
 *   Retention helpers (Story 32-4) derive every partition identifier from
 *   validated integer year/month values only — no user input ever reaches the
 *   SQL strings.
 */

import type { Prisma } from "@prisma/client";
import type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import { ACTIVITY_EVENT_PARTITION_NAME_PATTERN, partitionNameFor } from "../partition-naming.js";

const ACTIVITY_EVENT_TABLE = "ActivityEvent";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function assertValidPartitionName(name: string): void {
  const match = ACTIVITY_EVENT_PARTITION_NAME_PATTERN.exec(name);
  if (!match) {
    throw new Error(
      `Failed to use ActivityEvent partition: invalid partition name "${String(name)}"`,
    );
  }
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  if (year < 1 || year > 9999 || month < 1 || month > 12) {
    throw new Error(
      `Failed to use ActivityEvent partition: invalid partition name "${String(name)}"`,
    );
  }
}

export class ActivityEventRepository {
  /**
   * Append one validated ActivityEvent row. `event` must already have passed
   * `parseActivityEvent` (the service guarantees this); `createdAt` is left to
   * the DB default and never set by application code.
   */
  async insert(userId: string, event: ActivityEventInput): Promise<ActivityEventRecord> {
    const row = await prisma.activityEvent.create({
      data: {
        type: event.type,
        userId,
        payload: event.payload as Prisma.InputJsonValue,
      },
    });

    return {
      id: row.id,
      type: row.type,
      userId: row.userId,
      payload: row.payload,
      createdAt: row.createdAt.toISOString(),
    } as ActivityEventRecord;
  }

  /**
   * Append one validated ActivityEvent row inside the caller's transaction (Epic 45 blocking fix:
   * `review_rating` is written in the same transaction as the SrsCardState upsert). Unlike
   * `insert`, errors propagate so the enclosing transaction rolls back.
   */
  async insertWithin(
    tx: Prisma.TransactionClient,
    userId: string,
    event: ActivityEventInput,
  ): Promise<void> {
    await tx.activityEvent.create({
      data: {
        type: event.type,
        userId,
        payload: event.payload as Prisma.InputJsonValue,
      },
    });
  }

  /**
   * Count one learner's events of one type created at or after `since` (Epic 40 /
   * Story 40-5 readiness read). The type is a closed-union member chosen by the caller.
   */
  async countSince(userId: string, type: string, since: Date): Promise<number> {
    return prisma.activityEvent.count({
      where: { userId, type, createdAt: { gte: since } },
    });
  }

  /**
   * The creation times of one learner's events of the given types in `[from, to)`, oldest first (Epic 53 / Story
   * 53-1: the study-activity reader). An empty type list reads nothing.
   */
  async studyTimesBetween(
    userId: string,
    types: readonly string[],
    from: Date,
    to: Date,
  ): Promise<Date[]> {
    if (types.length === 0) return [];
    const rows = await prisma.activityEvent.findMany({
      where: { userId, type: { in: [...types] }, createdAt: { gte: from, lt: to } },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((row) => row.createdAt);
  }

  /** The latest creation time of one learner's events of the given types, or null (Epic 53 / Story 53-1). */
  async latestStudyTime(userId: string, types: readonly string[]): Promise<Date | null> {
    if (types.length === 0) return null;
    const row = await prisma.activityEvent.findFirst({
      where: { userId, type: { in: [...types] } },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return row ? row.createdAt : null;
  }

  /**
   * List one learner's events of one type created at or after `since`, oldest first (Epic 45 /
   * Story 45-05 fitting-job read: `createdAt` and `payload` only). A read only.
   */
  async listSince(
    userId: string,
    type: string,
    since: Date,
  ): Promise<{ createdAt: Date; payload: unknown }[]> {
    const rows = await prisma.activityEvent.findMany({
      where: { userId, type, createdAt: { gte: since } },
      select: { createdAt: true, payload: true },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((row) => ({ createdAt: row.createdAt, payload: row.payload }));
  }

  /**
   * List the distinct users whose events of one type created at or after `since` number at least
   * `minCount` (Epic 45 / Story 45-05 batch driver candidate read). Parameterised; a read only.
   */
  async listUserIdsWithCountAtLeast(
    type: string,
    since: Date,
    minCount: number,
  ): Promise<string[]> {
    if (!Number.isInteger(minCount) || minCount < 1) {
      throw new Error(
        "Failed to list ActivityEvent candidate users: minCount must be a positive integer",
      );
    }
    const rows = await prisma.$queryRaw<Array<{ userId: string }>>`
      SELECT "userId"
      FROM "ActivityEvent"
      WHERE "type" = ${type} AND "createdAt" >= ${since}
      GROUP BY "userId"
      HAVING COUNT(*) >= ${minCount}
      ORDER BY "userId"
    `;
    return (rows ?? []).map((row) => row.userId);
  }

  /**
   * Count one learner's events grouped by type, for the listed types only (Epic 43 / Story 43-04
   * learner-context signals). Types with no rows are omitted. A read only.
   */
  async countByType(
    userId: string,
    types: readonly string[],
  ): Promise<Array<{ type: string; count: number }>> {
    const groups = await prisma.activityEvent.groupBy({
      by: ["type"],
      where: { userId, type: { in: [...types] } },
      _count: { _all: true },
    });
    return groups.map((group) => ({ type: group.type, count: group._count._all }));
  }

  /**
   * Idempotently create the monthly partition covering `monthStart` (UTC
   * year/month). Bounds are derived from integer year/month values only.
   */
  async ensureMonthPartition(monthStart: Date): Promise<void> {
    if (!(monthStart instanceof Date) || Number.isNaN(monthStart.getTime())) {
      throw new Error("Failed to ensure ActivityEvent partition: invalid monthStart");
    }

    const year = monthStart.getUTCFullYear();
    const month = monthStart.getUTCMonth() + 1;
    const name = partitionNameFor(year, month);

    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    if (nextYear > 9999) {
      throw new Error(`Failed to ensure ActivityEvent partition: year overflow for ${name}`);
    }

    const from = `${year}-${pad2(month)}-01 00:00:00`;
    const to = `${nextYear}-${pad2(nextMonth)}-01 00:00:00`;
    const sql =
      `CREATE TABLE IF NOT EXISTS "${name}" PARTITION OF "${ACTIVITY_EVENT_TABLE}" ` +
      `FOR VALUES FROM ('${from}') TO ('${to}')`;

    await prisma.$executeRawUnsafe(sql);
  }

  /**
   * List the child partitions of `"ActivityEvent"` whose names match
   * `ActivityEvent_YYYY_MM`, sorted by month start ascending. Non-matching
   * relations are ignored.
   */
  async listMonthPartitions(): Promise<Array<{ name: string; monthStart: Date }>> {
    const rows = await prisma.$queryRaw<Array<{ name?: unknown }>>`
      SELECT child.relname AS name
      FROM pg_inherits
      JOIN pg_class parent ON parent.oid = pg_inherits.inhparent
      JOIN pg_class child ON child.oid = pg_inherits.inhrelid
      JOIN pg_namespace ns ON ns.oid = parent.relnamespace
      WHERE parent.relname = 'ActivityEvent'
        AND ns.nspname = current_schema()
        AND child.relispartition = true
    `;

    const partitions: Array<{ name: string; monthStart: Date }> = [];
    for (const row of rows ?? []) {
      const name = typeof row?.name === "string" ? row.name : "";
      const match = ACTIVITY_EVENT_PARTITION_NAME_PATTERN.exec(name);
      if (!match) continue;
      const year = Number.parseInt(match[1], 10);
      const month = Number.parseInt(match[2], 10);
      if (year < 1 || year > 9999 || month < 1 || month > 12) continue;
      partitions.push({ name, monthStart: new Date(Date.UTC(year, month - 1, 1)) });
    }
    return partitions.sort((a, b) => a.monthStart.getTime() - b.monthStart.getTime());
  }

  /** Drop one validated monthly partition (idempotent). */
  async dropPartition(name: string): Promise<void> {
    assertValidPartitionName(name);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "${name}"`);
  }

  /**
   * Bounded hard delete of rows with `createdAt < cutoff`. Targets the
   * validated boundary partition when supplied, else the parent table.
   * Returns the affected row count.
   */
  async deleteBefore(cutoff: Date, boundaryPartitionName?: string): Promise<number> {
    if (!(cutoff instanceof Date) || Number.isNaN(cutoff.getTime())) {
      throw new Error("Failed to delete expired ActivityEvent rows: invalid cutoff");
    }

    let target = ACTIVITY_EVENT_TABLE;
    if (boundaryPartitionName !== undefined) {
      assertValidPartitionName(boundaryPartitionName);
      target = boundaryPartitionName;
    }

    const affected = await prisma.$executeRawUnsafe(
      `DELETE FROM "${target}" WHERE "createdAt" < $1`,
      cutoff,
    );
    return typeof affected === "number" ? affected : Number(affected);
  }
}
