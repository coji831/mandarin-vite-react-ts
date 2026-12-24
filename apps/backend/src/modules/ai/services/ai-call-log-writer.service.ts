/**
 * @file apps/backend/src/modules/ai/services/ai-call-log-writer.service.ts
 * @description The single write path for AI/vendor calls (Epic 34 / Story
 *   34-3). `record(entry)` validates the entry through the strict Zod schema,
 *   generates the row `id` before the insert (the DB default supplies
 *   `createdAt`), inserts the row, then increments the quota counters:
 *     - registered (`userId`): `HINCRBY aicall:<userId>:<date>` (inputTokens,
 *       outputTokens, calls)
 *     - guest (`guestKey`, no `userId`): `INCRBY guestspend:<date>` (micro-USD)
 *       + the breaker check hook with the new total
 *     - guest-less (no `userId`, no `guestKey`): no counter write
 *   Key TTL uses the insert's UTC date (midnight crossing). The writer never
 *   fails the AI response: schema failures, DB failures and counter failures
 *   are logged and swallowed; a DB failure returns a synthetic handle.
 */

import { randomUUID } from "node:crypto";
import { createLogger } from "../../../shared/utils/logger.js";
import { parseAICallLogEntry } from "../schemas/ai-call-log-entry.schema.js";
import { parseAIOutcomePatch } from "../schemas/ai-outcome-patch.schema.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type {
  AICallLogEntry,
  AICallLogHandle,
  AICallLogRecord,
  AIOutcomePatch,
} from "../types/ai-call-log.js";
import { keyResetAtEpochSeconds, utcDateFromIso } from "./quota-time.js";
import type { QuotaCounterStore } from "./quota-counter.store.js";

const logger = createLogger("AICallLogWriter");

export type AIGuestSpendHook = (totalMicros: number, date: string) => Promise<void> | void;

export interface AICallLogWriterOptions {
  now?: () => Date;
  generateId?: () => string;
  /** Breaker check hook invoked after a guest `guestspend:` increment (Story 34-8). */
  onGuestSpend?: AIGuestSpendHook;
  /** Called after each recorded call, once its counters are written (cost alerts). */
  onRecorded?: () => void;
}

export class AICallLogWriter {
  private readonly now: () => Date;
  private readonly generateId: () => string;
  private readonly onGuestSpend?: AIGuestSpendHook;
  private readonly onRecorded?: () => void;

  constructor(
    private readonly repository: AICallLogRepository,
    private readonly counterStore: QuotaCounterStore,
    options: AICallLogWriterOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
    this.generateId = options.generateId ?? (() => randomUUID());
    this.onGuestSpend = options.onGuestSpend;
    this.onRecorded = options.onRecorded;
  }

  async record(entry: AICallLogEntry): Promise<AICallLogHandle> {
    const id = this.generateId();
    const syntheticHandle: AICallLogHandle = { id, createdAt: this.now().toISOString() };

    const parsed = parseAICallLogEntry(entry);
    if (!parsed.success) {
      logger.error("Failed to record AI call log: entry validation failed", parsed.error.issues);
      return syntheticHandle;
    }
    const data = parsed.data;

    let handle: AICallLogHandle = syntheticHandle;
    try {
      handle = await this.repository.insert({ id, ...data });
    } catch (error) {
      logger.error("Failed to insert AICallLog row — returning synthetic handle", error);
      handle = syntheticHandle;
    }

    const utcDate = utcDateFromIso(handle.createdAt);
    const resetAtEpoch = keyResetAtEpochSeconds(utcDate);

    await this.writeCounters(data, utcDate, resetAtEpoch);
    this.onRecorded?.();
    return handle;
  }

  /**
   * Link a user outcome to an existing call row (Epic 34 / Story 34-9).
   * Only the outcome columns are updated, addressed by `(id, createdAt)`
   * (partition-pruned). The patch is Zod-validated; an unknown call id is a
   * no-op with a warning; failures are logged and swallowed (the writer never
   * fails the caller). A scrubbed row is still updatable.
   */
  async recordOutcome(handle: AICallLogHandle, patch: AIOutcomePatch): Promise<void> {
    const parsed = parseAIOutcomePatch(patch);
    if (!parsed.success) {
      logger.warn("Failed to record AI call outcome: patch validation failed", {
        callId: handle?.id,
        issues: parsed.error.issues,
      });
      return;
    }

    try {
      const affected = await this.repository.updateOutcome(handle, parsed.data, this.now());
      if (affected === 0) {
        logger.warn("AI call outcome update matched no AICallLog row", { callId: handle.id });
      }
    } catch (error) {
      logger.error("Failed to record AI call outcome", error);
    }
  }

  private async writeCounters(
    data: AICallLogRecord,
    utcDate: string,
    resetAtEpoch: number,
  ): Promise<void> {
    if (data.userId !== null) {
      const hashKey = `aicall:${data.userId}:${utcDate}`;
      try {
        await this.counterStore.incrementHash(
          hashKey,
          "inputTokens",
          data.inputTokens,
          resetAtEpoch,
        );
        await this.counterStore.incrementHash(
          hashKey,
          "outputTokens",
          data.outputTokens,
          resetAtEpoch,
        );
        await this.counterStore.incrementHash(hashKey, "calls", 1, resetAtEpoch);
      } catch (error) {
        logger.warn("Failed to increment aicall counters", error);
      }
      return;
    }

    if (data.guestKey === null) {
      // Guest-less internal call: no counter write.
      return;
    }

    const spendKey = `guestspend:${utcDate}`;
    try {
      const totalMicros = await this.counterStore.incrementString(
        spendKey,
        data.costMicros,
        resetAtEpoch,
      );
      if (this.onGuestSpend !== undefined) {
        try {
          await this.onGuestSpend(totalMicros, utcDate);
        } catch (error) {
          logger.warn("Failed to evaluate guest spend breaker hook", error);
        }
      }
    } catch (error) {
      logger.warn("Failed to increment guestspend counter", error);
    }
  }
}
