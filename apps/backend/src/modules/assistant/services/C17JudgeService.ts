/**
 * @file apps/backend/src/modules/assistant/services/C17JudgeService.ts
 * @description C17 judge spot-check (Epic 44 / Story 44-06). After a Made-for-You set is charged and returned, a
 *   deterministic 10 % sample is judged by a model through `AI_GATEWAY` (task `c17_judge`). Each sampled set writes one
 *   structured record.
 *
 *   Contract:
 *   - `submit` never blocks and never throws. It decides the sample synchronously, then hands the judge to the
 *     scheduler. The default scheduler runs the judge after the response has been returned (`setImmediate`).
 *   - The judge never changes, delays or fails the learner response. Every failure is caught inside the judge and
 *     logged; the judge output is never returned to a caller.
 *   - The judge is charged to the system daily call cap, never to `IAIQuota`. This service has no quota dependency.
 *     The gateway call carries no learner identity (`userId` and `guestKey` are null), so the AI call log writes no
 *     per-learner counter and the guest breaker is not incremented.
 *   - Cap decision: the counter is incremented, then compared with the cap. A count above the cap is `exhausted` and
 *     the judge is skipped with no model call. A counter failure is `unavailable` and also skips the judge: a spend
 *     control that cannot be read fails closed.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import {
  resolvePrompt,
  type AIUsageContext,
  type IAIGateway,
  type QuotaCounterStore,
} from "../../ai/index.js";
import type { C17JudgePromptOutput } from "../../../prompts/index.js";
import type { GeneratedItem } from "@mandarin/shared-types";
import {
  C17_JUDGE_FEATURE,
  c17CapKey,
  c17CapResetAtEpochSeconds,
  c17SubjectKey,
  isC17JudgeSampled,
  type C17CapDecision,
  type C17JudgeLogRecord,
} from "../types/c17-judge.js";

const logger = createLogger("C17JudgeService");

/** One successful Made-for-You set, as the learner receives it (sanitized by the Guardian). */
export interface C17JudgeSubmission {
  contentId: string;
  items: readonly GeneratedItem[];
  /** Read only for the sampling subject. Never forwarded to the gateway or the log. */
  actor: AIUsageContext;
}

export interface C17JudgeServiceDeps {
  gateway: IAIGateway;
  /** Only `incrementString` is used, for the UTC-day system cap counter. */
  counter: Pick<QuotaCounterStore, "incrementString">;
  /** The system daily call cap (see `C17_JUDGE_DEFAULT_DAILY_CALL_CAP`). Injected so tests and owners can set it. */
  dailyCallCap: number;
  now?: () => Date;
  /** Runs the judge task. The default defers it past the response. Tests inject a scheduler that collects promises. */
  scheduler?: (task: () => Promise<void>) => void;
  /** Writes one structured record. The default writes a JSON-shaped info line. */
  emit?: (record: C17JudgeLogRecord) => void;
}

function defaultScheduler(task: () => Promise<void>): void {
  setImmediate(() => {
    void task();
  });
}

function defaultEmit(record: C17JudgeLogRecord): void {
  logger.info("c17_judge", record);
}

export class C17JudgeService {
  private readonly now: () => Date;
  private readonly scheduler: (task: () => Promise<void>) => void;
  private readonly emit: (record: C17JudgeLogRecord) => void;

  constructor(private readonly deps: C17JudgeServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.scheduler = deps.scheduler ?? defaultScheduler;
    this.emit = deps.emit ?? defaultEmit;
  }

  /**
   * Decides the sample for one successful set and schedules the judge when it is sampled. Returns nothing and never
   * throws; a set outside the sample costs no work and writes no record.
   */
  submit(submission: C17JudgeSubmission): void {
    try {
      const subjectKey = c17SubjectKey(submission.actor);
      if (subjectKey === null || !isC17JudgeSampled(subjectKey, submission.contentId)) {
        return;
      }
      this.scheduler(() => this.judgeSample(submission));
    } catch (error) {
      logger.warn("Failed to schedule C17 judge sample", error);
    }
  }

  /** Runs the cap check and, when allowed, one judge call. Never rejects. */
  private async judgeSample(submission: C17JudgeSubmission): Promise<void> {
    const capDecision = await this.reserveCap();
    if (capDecision !== "allowed") {
      this.emitRecord(submission.contentId, null, capDecision);
      return;
    }

    try {
      const prompt = resolvePrompt("c17_judge", {
        items: submission.items.map((item) => ({ kind: item.kind, text: item.text })),
      });
      const result = await this.deps.gateway.generate<C17JudgePromptOutput>({
        task: "c17_judge",
        prompt,
        context: {
          surface: C17_JUDGE_FEATURE,
          userId: null,
          guestKey: null,
          requestId: currentRequestId() ?? null,
        },
      });
      const verdict = result.ok && result.data !== null ? result.data.verdict : null;
      this.emitRecord(submission.contentId, verdict, "allowed");
    } catch (error) {
      logger.warn("Failed to judge generated content sample", error);
      this.emitRecord(submission.contentId, null, "allowed");
    }
  }

  /** Increments the UTC-day counter and compares it with the cap. Never throws. */
  private async reserveCap(): Promise<C17CapDecision> {
    const now = this.now();
    try {
      const total = await this.deps.counter.incrementString(
        c17CapKey(now),
        1,
        c17CapResetAtEpochSeconds(now),
      );
      return total <= this.deps.dailyCallCap ? "allowed" : "exhausted";
    } catch (error) {
      logger.warn("Failed to read C17 judge system cap", error);
      return "unavailable";
    }
  }

  private emitRecord(
    contentId: string,
    verdict: C17JudgePromptOutput["verdict"] | null,
    capDecision: C17CapDecision,
  ): void {
    try {
      this.emit({
        event: "c17_judge",
        contentId,
        verdict,
        agreement: verdict === null ? null : verdict === "acceptable",
        sampled: true,
        capDecision,
      });
    } catch (error) {
      logger.warn("Failed to write C17 judge record", error);
    }
  }
}

export function createC17JudgeService(deps: C17JudgeServiceDeps): C17JudgeService {
  return new C17JudgeService(deps);
}
