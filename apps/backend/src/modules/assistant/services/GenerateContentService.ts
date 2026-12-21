/**
 * @file apps/backend/src/modules/assistant/services/GenerateContentService.ts
 * @description Made-for-You builder (Epic 44 / Story 44-03). Builds a lesson from the learner's studied items, checked by
 *   the Content-Guardian, and charges `IAIQuota` (feature `made_for_you`) only after a Guardian-passed body.
 *
 *   Order of work, cheapest refusal first:
 *     1. Studied set (`StudiedSetLoader`): empty vocabulary is a cold start, refused with no model call and no charge.
 *        A guest owner has no study rows, so a guest is refused here too (44-01 loader contract).
 *     2. Quota pre-check (`IAIQuota.state` + `hasQuotaHeadroom`): no headroom means refused with no model call.
 *     3. Generation through `AI_GATEWAY` (task `made_for_you`). A gateway failure throws and charges nothing.
 *     4. Guardian (`ContentGuardian.check`) with the real context. A rejection gets one regeneration; a second
 *        rejection throws `ContentRejectedError` and charges nothing.
 *     5. `IAIQuota.consume` only after a Guardian-passed body. No idempotency key is sent in v1 (D7).
 *     6. C17 judge sample (Story 44-06): `judge.submit` after the charge. Non-blocking, never throws, and never
 *        touches the learner quota; the judge runs after the response is returned.
 *      A Guardian-passed set must also match `targetCount` (exact) and `focus`; a mismatch is handled as a rejection.
 *   The Guardian and quota are the only gates between the model and the learner; the prompt is advisory.
 */

import { randomUUID } from "node:crypto";
import type {
  AIQuotaState,
  GeneratedContent,
  GenerateContentRequest,
  GenerateContentResponse,
  IAIQuota,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import { resolvePrompt, type AIUsageContext, type IAIGateway } from "../../ai/index.js";
import type { MadeForYouPromptOutput } from "../../../prompts/index.js";
import {
  ContentGuardian,
  createGuardianContext,
  wordIdsFromStudiedKeys,
  type GuardianContextInput,
} from "../types/guardian.js";
import {
  ContentGenerationError,
  ContentQuotaExhaustedError,
  ContentRejectedError,
  ContentStudiedSetEmptyError,
  GENERATE_CONTENT_MAX_ATTEMPTS,
  nextUtcMidnightIso,
} from "../types/generate-content.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import type { StudiedSetLoader } from "./StudiedSetLoader.js";
import type { C17JudgeService } from "./C17JudgeService.js";
import { hasQuotaHeadroom } from "./ExplainService.js";

const logger = createLogger("GenerateContentService");

/** The AI feature the Made-for-You quota is charged to (Epic 44 D7). */
const MADE_FOR_YOU_FEATURE = "made_for_you" as const;

export interface GenerateContentServiceDeps {
  studiedSet: Pick<StudiedSetLoader, "load">;
  words: GuardianContextInput["words"];
  grammar: GuardianContextInput["grammar"];
  guardian: ContentGuardian;
  gateway: IAIGateway;
  quota: IAIQuota;
  /** Mints the `GeneratedContent.contentId` of each candidate set. Injected so tests fix the id. */
  newContentId?: () => string;
  /** The instant a quota refusal is raised at. Injected so tests pin the UTC day that sets `resetAt`. */
  clock?: () => Date;
  /**
   * C17 judge sample (Story 44-06). Called once per charged set; it samples, schedules and returns at once. It is
   * optional so a deployment without the judge wired behaves exactly as before.
   */
  judge?: Pick<C17JudgeService, "submit">;
}

/** The learner identity for the studied set, or the usage identity for quota. Never a raw device id. */
function ownerFromActor(actor: AIUsageContext): ConversationOwner {
  if (typeof actor.userId === "string" && actor.userId !== "") {
    return { userId: actor.userId };
  }
  if (typeof actor.guestKey === "string" && actor.guestKey !== "") {
    return { guestKey: actor.guestKey };
  }
  throw new Error("Failed to generate content: no learner or guest identity on the request");
}

/**
 * Why a Guardian-passed set does not match the request, or null when it does. `targetCount` is exact (the prompt asks
 * for exactly that many) and `focus` narrows every item to one kind; an omitted focus allows both kinds.
 */
function requestMismatch(
  request: GenerateContentRequest,
  content: GeneratedContent,
): "target_count" | "focus" | null {
  if (content.items.length !== request.targetCount) {
    return "target_count";
  }
  if (request.focus !== undefined) {
    const kind = request.focus === "vocab" ? "word" : "grammar";
    if (content.items.some((item) => item.kind !== kind)) {
      return "focus";
    }
  }
  return null;
}

export class GenerateContentService {
  private readonly newContentId: () => string;
  private readonly clock: () => Date;

  constructor(private readonly deps: GenerateContentServiceDeps) {
    this.newContentId = deps.newContentId ?? randomUUID;
    this.clock = deps.clock ?? (() => new Date());
  }

  /**
   * Builds one Made-for-You lesson. Throws a typed refusal (`ContentStudiedSetEmptyError`,
   * `ContentQuotaExhaustedError`, `ContentRejectedError`, `ContentGenerationError`) for every failure path; a refusal
   * charges nothing.
   */
  async generate(
    request: GenerateContentRequest,
    actor: AIUsageContext,
  ): Promise<GenerateContentResponse> {
    const owner = ownerFromActor(actor);
    const studiedKeys = await this.deps.studiedSet.load(owner);
    const allowedWordIds = [...wordIdsFromStudiedKeys(studiedKeys)].sort();
    if (allowedWordIds.length === 0) {
      throw new ContentStudiedSetEmptyError();
    }

    const quotaScope = {
      feature: MADE_FOR_YOU_FEATURE,
      userId: actor.userId ?? null,
      guestKey: actor.guestKey ?? null,
    };
    const headroomState: AIQuotaState = await this.deps.quota.state(quotaScope);
    if (!hasQuotaHeadroom(headroomState)) {
      throw new ContentQuotaExhaustedError("headroom", nextUtcMidnightIso(this.clock()));
    }

    const guardianContext = createGuardianContext({
      studiedKeys,
      words: this.deps.words,
      grammar: this.deps.grammar,
    });
    const content = await this.generateAccepted(request, allowedWordIds, guardianContext, actor);

    const decision = await this.deps.quota.consume(quotaScope);
    if (!decision.allowed) {
      throw new ContentQuotaExhaustedError(decision.reason, nextUtcMidnightIso(this.clock()));
    }

    this.deps.judge?.submit({ contentId: content.contentId, items: content.items, actor });

    logger.info("Generated made-for-you content", {
      targetCount: request.targetCount,
      itemCount: content.items.length,
    });
    return {
      content,
      quotaRemaining: decision.remaining,
      resetAt: decision.resetAt,
    };
  }

  /**
   * One generation, plus one regeneration when the Guardian rejects the first candidate or the set misses the request. Returns the sanitized set
   * only when `ok` is true; a gateway failure throws `ContentGenerationError`.
   */
  private async generateAccepted(
    request: GenerateContentRequest,
    allowedWordIds: readonly string[],
    guardianContext: ReturnType<typeof createGuardianContext>,
    actor: AIUsageContext,
  ): Promise<GeneratedContent> {
    for (let attempt = 1; attempt <= GENERATE_CONTENT_MAX_ATTEMPTS; attempt += 1) {
      const prompt = resolvePrompt("made_for_you", {
        targetCount: request.targetCount,
        focus: request.focus ?? null,
        allowedWordIds,
      });
      const result = await this.deps.gateway.generate<MadeForYouPromptOutput>({
        task: "made_for_you",
        prompt,
        context: {
          surface: MADE_FOR_YOU_FEATURE,
          userId: actor.userId ?? null,
          guestKey: actor.guestKey ?? null,
          requestId: currentRequestId() ?? null,
        },
      });
      if (!result.ok || result.data === null) {
        throw new ContentGenerationError(`gateway ${result.errorCode ?? "failed"}`);
      }

      const verdict = await this.deps.guardian.check(
        { contentId: this.newContentId(), items: result.data.items },
        guardianContext,
      );
      if (verdict.ok) {
        const mismatch = requestMismatch(request, verdict.sanitized);
        if (mismatch === null) {
          return verdict.sanitized;
        }
        logger.info("Made-for-you candidate does not match the request", { attempt, mismatch });
        continue;
      }
      logger.info("Made-for-you candidate rejected by content guardian", {
        attempt,
        violationCodes: verdict.violations.map((violation) => violation.code),
      });
    }
    throw new ContentRejectedError(GENERATE_CONTENT_MAX_ATTEMPTS);
  }
}

export function createGenerateContentService(
  deps: GenerateContentServiceDeps,
): GenerateContentService {
  return new GenerateContentService(deps);
}
