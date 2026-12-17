/**
 * @file apps/backend/src/modules/activity/repositories/ActivityEventRepository.ts
 * @description Prisma data access for the append-only `ActivityEvent` log
 *   (Epic 32 / Story 32-3). The ONLY production file that touches the
 *   ActivityEvent delegate — asserted statically by
 *   `__tests__/activity-event-writer.test.ts`. Services never call Prisma
 *   directly; `ActivityService` is the single public write entry.
 *
 *   The server-time anchor is the database `createdAt` default: this repository
 *   never sends `createdAt` on the insert (`data` carries only `type`,
 *   `userId`, `payload`). The created row's `createdAt` is mapped back as an
 *   ISO-8601 string in `ActivityEventRecord`.
 */

import type { Prisma } from "@prisma/client";
import type { ActivityEventInput, ActivityEventRecord } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";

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
}
