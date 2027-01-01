/**
 * @file apps/backend/src/modules/exam-prep/services/ExamSummaryService.ts
 * @description Thin LLM summary of a scored mock (Epic 46 / Story 46-8). Runs for a registered user only, under
 *   Epic 34's `IAIQuota` (feature `exam_prep_summary`, no local cap). Order, cheapest refusal first:
 *     1. Guest (no `userId`): deterministic template, no quota call, no model call.
 *     2. Quota pre-check (`IAIQuota.state` + `hasQuotaHeadroom`): no headroom is the deterministic summary plus `resetAt`.
 *     3. One gateway call (task `exam_prep_summary`). An error is the deterministic summary and charges nothing.
 *     4. Summary Guardian (the assistant's `checkSummaryText`, numbers limited to the score's own). A rejection is the
 *        deterministic summary and charges nothing.
 *     5. `IAIQuota.consume` only after a Guardian-passed text. A refused consume discards the text.
 *   Known limitation (Epic 44 gate 12, LOW): the check (3, `state`) and the charge (5, `consume`) are separate around the
 *   model call, so concurrent calls from one user can each pass the check and overshoot the budget by the number in
 *   flight. This is accepted, not redesigned (the quota contract is Epic 34's); a test records it. The method never throws.
 */
import type { AIQuotaState, IAIQuota } from "@mandarin/shared-types";
import { resolvePrompt, type IAIGateway } from "../../ai/index.js";
import type { ExamPrepSummaryPromptOutput } from "../../../prompts/index.js";
import { checkSummaryText, hasQuotaHeadroom, nextUtcMidnightIso } from "../../assistant/index.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import { createLogger } from "../../../shared/utils/logger.js";
import {
  EXAM_SUMMARY_FEATURE,
  PREDICTION_PASS_THRESHOLD,
  type ExamSummary,
  type MockScore,
} from "../types/index.js";
import { deterministicSummary } from "./deterministic-summary.js";

const logger = createLogger("ExamSummaryService");

export interface ExamSummaryServiceDeps {
  gateway: IAIGateway;
  quota: IAIQuota;
  /** The instant a quota refusal is raised at. Injected so tests pin the UTC day that sets `resetAt`. */
  clock?: () => Date;
}

export class ExamSummaryService {
  private readonly clock: () => Date;

  constructor(private readonly deps: ExamSummaryServiceDeps) {
    this.clock = deps.clock ?? (() => new Date());
  }

  /** A guest's summary: the deterministic template, with no quota call and no model call. */
  summarizeForGuest(score: MockScore): ExamSummary {
    return {
      text: deterministicSummary(score),
      source: "deterministic",
      quotaExhausted: false,
      resetAt: null,
    };
  }

  /** A registered user's summary of one scored mock; see the file header for the order of work. */
  async summarizeForUser(score: MockScore, userId: string): Promise<ExamSummary> {
    const fallback = deterministicSummary(score);
    const exhausted = (resetAt: string): ExamSummary => ({
      text: fallback,
      source: "deterministic",
      quotaExhausted: true,
      resetAt,
    });
    const deterministic: ExamSummary = {
      text: fallback,
      source: "deterministic",
      quotaExhausted: false,
      resetAt: null,
    };

    try {
      const scope = { feature: EXAM_SUMMARY_FEATURE, userId, guestKey: null };
      const state: AIQuotaState = await this.deps.quota.state(scope);
      if (!hasQuotaHeadroom(state)) {
        return exhausted(nextUtcMidnightIso(this.clock()));
      }

      const prompt = resolvePrompt("exam_prep_summary", {
        level: score.level,
        correct: score.correct,
        total: score.total,
        parts: score.parts.map((part) => ({
          part: part.part,
          correct: part.correct,
          total: part.total,
        })),
        scaledScore: score.scaledScore,
        passThreshold: PREDICTION_PASS_THRESHOLD,
      });
      const result = await this.deps.gateway.generate<ExamPrepSummaryPromptOutput>({
        task: "exam_prep_summary",
        prompt,
        context: {
          surface: EXAM_SUMMARY_FEATURE,
          userId,
          guestKey: null,
          requestId: currentRequestId() ?? null,
        },
      });
      if (!result.ok || result.data === null) {
        logger.warn("Exam summary generation failed", { errorCode: result.errorCode ?? null });
        return deterministic;
      }

      const allowedNumbers = new Set(
        [
          score.level,
          score.correct,
          score.total,
          score.scaledScore,
          PREDICTION_PASS_THRESHOLD,
          ...score.parts.flatMap((part) => [part.correct, part.total]),
        ].map(String),
      );
      const text = checkSummaryText(result.data.summary, allowedNumbers);
      if (text === null) {
        logger.info("Exam summary rejected by the summary guardian");
        return deterministic;
      }

      const decision = await this.deps.quota.consume(scope);
      if (!decision.allowed) {
        return exhausted(decision.resetAt);
      }
      return { text, source: "llm", quotaExhausted: false, resetAt: null };
    } catch (error) {
      logger.warn("Failed to summarize exam result", error);
      return deterministic;
    }
  }
}
