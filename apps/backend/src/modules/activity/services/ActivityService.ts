/**
 * @file apps/backend/src/modules/activity/services/ActivityService.ts
 * @description The single public ActivityEvent write path (Epic 32 / Story
 *   32-3). `record(userId, event)` is synchronous and fire-and-forget: it
 *   validates at the boundary (strict Zod + recursive no-PII walk), drops and
 *   warns on an empty/absent `userId` or an invalid payload, and never throws
 *   or delays the caller. Persistence failures are logged only.
 *
 *   In-flight inserts are tracked so `drain()` (tests / shutdown) can await
 *   every pending write; `drain()` swallows rejections and never rethrows.
 *   The five closed-epic emitters wired in Story 32-5 call `record`: auth
 *   (`account_registered`), review (`review_rating`), quiz (`quiz_completed`),
 *   tone-gate (`gate_passed`) and goal-router (`track_selected`).
 */

import type { Prisma } from "@prisma/client";
import type { ActivityEventInput } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";
import { parseActivityEvent } from "../schemas/activity-event.schema.js";

const logger = createLogger("activity");

export class ActivityService {
  private readonly inFlight = new Set<Promise<void>>();

  constructor(private readonly repository: ActivityEventRepository) {}

  /**
   * Validate and enqueue one activity event. Synchronous `void` — never
   * returns a promise, never throws, never delays the caller. The parsed
   * event (not the raw input) is what reaches the repository.
   */
  record(userId: string, event: ActivityEventInput): void {
    if (typeof userId !== "string" || userId.trim().length === 0) {
      logger.warn("Dropped activity event: missing userId");
      return;
    }

    // `parseActivityEvent` enforces the strict per-member schemas AND the
    // recursive no-PII key walk at any depth — both failures land here.
    const parsed = parseActivityEvent(event);
    if (!parsed.success) {
      logger.warn("Dropped activity event: validation failed", parsed.error.issues);
      return;
    }

    const write = (async () => {
      try {
        await this.repository.insert(userId, parsed.data);
      } catch (err) {
        logger.error("Failed to persist activity event", err);
      }
    })();

    this.inFlight.add(write);
    const settle = () => {
      this.inFlight.delete(write);
    };
    write.then(settle, settle);
  }

  /**
   * Validate and write one activity event inside the caller's transaction (Epic 45 blocking fix).
   * Unlike `record`, this is awaited and never swallows: validation failure and persistence
   * failure both throw, so the enclosing transaction rolls back with the caller's own write.
   */
  async recordWithin(
    tx: Prisma.TransactionClient,
    userId: string,
    event: ActivityEventInput,
  ): Promise<void> {
    if (typeof userId !== "string" || userId.trim().length === 0) {
      throw new Error("Failed to record activity event: missing userId");
    }
    const parsed = parseActivityEvent(event);
    if (!parsed.success) {
      throw new Error("Failed to record activity event: validation failed");
    }
    await this.repository.insertWithin(tx, userId, parsed.data);
  }

  /**
   * Count one learner's `pinyin_reveal_logged` events created since `since` (Epic 40 / Story
   * 40-5). A read for the readiness diagnostic only: it never writes and never changes the
   * write path above.
   */
  async countRevealTapsSince(userId: string, since: Date): Promise<number> {
    return this.repository.countSince(userId, "pinyin_reveal_logged", since);
  }

  /**
   * Count one learner's events of one type created at or after `since` (Epic 45 / Story 45-05
   * fitting job). A read only: it never writes and never changes the write path above.
   */
  async countEventsSince(userId: string, type: string, since: Date): Promise<number> {
    return this.repository.countSince(userId, type, since);
  }

  /**
   * List one learner's events of one type created at or after `since`, oldest first (Epic 45 /
   * Story 45-05 fitting job). A read only: it never writes.
   */
  async listEventsSince(
    userId: string,
    type: string,
    since: Date,
  ): Promise<{ createdAt: Date; payload: unknown }[]> {
    return this.repository.listSince(userId, type, since);
  }

  /**
   * List the distinct users with at least `minCount` events of one type created at or after
   * `since` (Epic 45 / Story 45-05 batch driver candidate read). A read only: it never writes.
   */
  async listUserIdsWithEventCountSince(
    type: string,
    since: Date,
    minCount: number,
  ): Promise<string[]> {
    return this.repository.listUserIdsWithCountAtLeast(type, since, minCount);
  }

  /**
   * Count one learner's events grouped by type for the listed types (Epic 43 / Story 43-04
   * learner-context signals). A read for the assistant snapshot only: it never writes.
   */
  async countEventsByType(
    userId: string,
    types: readonly string[],
  ): Promise<Array<{ type: string; count: number }>> {
    return this.repository.countByType(userId, types);
  }

  /**
   * Await every in-flight insert (tests / shutdown). Rejections are swallowed;
   * this method never rethrows. Loops until the tracking set is empty so
   * writes enqueued while draining are also awaited.
   */
  async drain(): Promise<void> {
    while (this.inFlight.size > 0) {
      const pending = Array.from(this.inFlight);
      await Promise.allSettled(pending);
      for (const write of pending) {
        this.inFlight.delete(write);
      }
    }
  }
}
