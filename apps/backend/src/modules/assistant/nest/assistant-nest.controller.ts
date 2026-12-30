/**
 * @file apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts
 * @description NestJS controller for the assistant surface (Epic 42 / Story 42-6, D3, D4).
 *
 * Routes (ROUTE_PATTERNS.assistantExplain / assistantFeedback / assistantGenerateContent):
 *   - `POST /v1/assistant/explain`   → `@UseGuards(OptionalAuthGuard)`. Guests read the cache and
 *     shared rows first and generate under the demo quota (AC5); the actor comes from
 *     `buildAIUsageContext(req)`.
 *   - `POST /v1/assistant/feedback`  → `@UseGuards(RequireAuthGuard)`. Authenticated only: a guest
 *     gets 401 `AUTH_REQUIRED` before the handler runs, so guests never write (D4).
 *   - `POST /v1/assistant/generate/content` → `@UseGuards(OptionalAuthGuard)`. The Made-for-You
 *     builder (Epic 44 / Story 44-03). Success is `{ success: true, data }`; refusals are error
 *     envelopes and charge nothing.
 *   - `GET /v1/assistant/daily-plan` → `@UseGuards(OptionalAuthGuard)`. The rule-scheduled daily plan with a cached
 *     summary (Epic 44 / Story 44-04). A guest gets the rule-only plan with no model call and no quota.
 *   - `GET /v1/assistant/daily-steps` → `@UseGuards(OptionalAuthGuard)`. The daily step list with fixed time estimates
 *     (Epic 51 / Story 51-2). A guest gets the empty list with no read.
 *
 * Input is validated here at the boundary (fail-fast). Error bodies follow the global
 * `AppExceptionFilter` envelope `{ code, message, requestId }`; messages use "Failed to {action}
 * {resource}".
 */

import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  InternalServerErrorException,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { HSK_LEVELS } from "@mandarin/shared-constants";
import type {
  ContentDailyPlanEnvelope,
  DailyStepListEnvelope,
  ExplainRequest,
  ExplainResponse,
  FeedbackRequest,
  FeedbackResponse,
  GenerateContentEnvelope,
  GenerateContentFocus,
  GenerateContentRequest,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { buildAIUsageContext } from "../../ai/index.js";
import { ExplainService } from "../services/ExplainService.js";
import { AssistantFeedbackService } from "../services/AssistantFeedbackService.js";
import { GenerateContentService } from "../services/GenerateContentService.js";
import { DailyPlanService } from "../services/DailyPlanService.js";
import { DailyStepListService } from "../services/DailyStepListService.js";
import { parseDailyStepTzOffset } from "../types/daily-step-list.js";
import { ExplainGenerationError } from "../types/explain.js";
import { FEEDBACK_EXPLAIN_ID_MAX_LENGTH, FEEDBACK_NOTE_MAX_LENGTH } from "../types/feedback.js";
import {
  ContentGenerationError,
  ContentQuotaExhaustedError,
  ContentRejectedError,
  ContentStudiedSetEmptyError,
  GENERATE_CONTENT_TARGET_MAX,
  GENERATE_CONTENT_TARGET_MIN,
} from "../types/generate-content.js";

const logger = createLogger("AssistantNestController");

/** Content kinds the explain subject source can resolve (`ExplainSubjectRepository`). */
const EXPLAIN_KINDS: ReadonlySet<string> = new Set(["word", "grammar"]);

/** Content id length cap at the boundary. */
const EXPLAIN_CONTENT_ID_MAX_LENGTH = 200;

const FEEDBACK_ALLOWED_KEYS: ReadonlySet<string> = new Set(["explainId", "note"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Returns the validated explain request, or throws a 400 naming the first invalid field. */
function parseExplainBody(body: unknown): ExplainRequest {
  if (!isPlainObject(body)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to explain item: body must be an object",
    });
  }
  const { contentId, kind, level } = body;
  if (typeof contentId !== "string" || contentId.trim() === "") {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to explain item: contentId must be a non-empty string",
    });
  }
  if (contentId.length > EXPLAIN_CONTENT_ID_MAX_LENGTH) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to explain item: contentId must be ${EXPLAIN_CONTENT_ID_MAX_LENGTH} characters or fewer`,
    });
  }
  if (typeof kind !== "string" || !EXPLAIN_KINDS.has(kind)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to explain item: kind must be one of word, grammar",
    });
  }
  if (typeof level !== "number" || !(HSK_LEVELS as readonly number[]).includes(level)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to explain item: level must be an HSK level (${HSK_LEVELS.join(", ")})`,
    });
  }
  return { contentId, kind, level };
}

/** Returns the validated feedback request, or throws a 400 naming the first invalid field. */
function parseFeedbackBody(body: unknown): FeedbackRequest {
  if (!isPlainObject(body)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to submit feedback: body must be an object",
    });
  }
  for (const key of Object.keys(body)) {
    if (!FEEDBACK_ALLOWED_KEYS.has(key)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: `Failed to submit feedback: unknown field "${key}"`,
      });
    }
  }
  const { explainId, note } = body;
  if (typeof explainId !== "string" || explainId.trim() === "") {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to submit feedback: explainId must be a non-empty string",
    });
  }
  if (explainId.length > FEEDBACK_EXPLAIN_ID_MAX_LENGTH) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to submit feedback: explainId must be ${FEEDBACK_EXPLAIN_ID_MAX_LENGTH} characters or fewer`,
    });
  }
  if (note !== undefined) {
    if (typeof note !== "string") {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to submit feedback: note must be a string",
      });
    }
    if (note.trim().length > FEEDBACK_NOTE_MAX_LENGTH) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: `Failed to submit feedback: note must be ${FEEDBACK_NOTE_MAX_LENGTH} characters or fewer`,
      });
    }
    return { explainId, note };
  }
  return { explainId };
}

const GENERATE_CONTENT_ALLOWED_KEYS: ReadonlySet<string> = new Set([
  "kind",
  "targetCount",
  "focus",
]);

function isGenerateContentFocus(value: string): value is GenerateContentFocus {
  return value === "vocab" || value === "grammar";
}

/** Returns the validated generate request, or throws a 400 naming the first invalid field. */
function parseGenerateContentBody(body: unknown): GenerateContentRequest {
  if (!isPlainObject(body)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to generate content: body must be an object",
    });
  }
  for (const key of Object.keys(body)) {
    if (!GENERATE_CONTENT_ALLOWED_KEYS.has(key)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: `Failed to generate content: unknown field "${key}"`,
      });
    }
  }
  const { kind, targetCount, focus } = body;
  if (kind !== "made_for_you") {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to generate content: kind must be made_for_you",
    });
  }
  if (
    typeof targetCount !== "number" ||
    !Number.isInteger(targetCount) ||
    targetCount < GENERATE_CONTENT_TARGET_MIN ||
    targetCount > GENERATE_CONTENT_TARGET_MAX
  ) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: `Failed to generate content: targetCount must be an integer from ${GENERATE_CONTENT_TARGET_MIN} to ${GENERATE_CONTENT_TARGET_MAX}`,
    });
  }
  if (focus === undefined) {
    return { kind, targetCount };
  }
  if (typeof focus !== "string" || !isGenerateContentFocus(focus)) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to generate content: focus must be one of vocab, grammar",
    });
  }
  return { kind, targetCount, focus };
}

@Controller("v1/assistant")
export class AssistantNestController {
  constructor(
    @Inject(ExplainService) private readonly explainService: ExplainService,
    @Inject(AssistantFeedbackService) private readonly feedbackService: AssistantFeedbackService,
    @Inject(GenerateContentService) private readonly contentService: GenerateContentService,
    @Inject(DailyPlanService) private readonly dailyPlanService: DailyPlanService,
    @Inject(DailyStepListService) private readonly dailyStepListService: DailyStepListService,
  ) {}

  /**
   * POST /v1/assistant/explain
   * Explain one content item through the cache-first chain. A quota refusal is a structured
   * `quota_exhausted` status with HTTP 200 (no generation, nothing consumed); a generation
   * failure maps to 503.
   */
  @Post("explain")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async explain(@Body() body: unknown, @Req() req: Request): Promise<ExplainResponse> {
    const explainRequest = parseExplainBody(body);
    try {
      return await this.explainService.explain(explainRequest, buildAIUsageContext(req));
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      if (err instanceof ExplainGenerationError) {
        logger.warn("Explain generation failed", err);
        throw new ServiceUnavailableException({
          code: "SERVICE_UNAVAILABLE",
          message: "Failed to generate explanation",
        });
      }
      logger.error("Failed to explain item", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to explain item",
      });
    }
  }

  /**
   * POST /v1/assistant/feedback
   * Store one "report a mistake" row for the authenticated user. Guests never reach this
   * handler: RequireAuthGuard rejects them with 401 first.
   */
  @Post("feedback")
  @HttpCode(201)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async feedback(@Body() body: unknown, @Req() req: Request): Promise<FeedbackResponse> {
    const feedbackRequest = parseFeedbackBody(body);
    const userId = req.userId as string | undefined;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_REQUIRED",
        message: "Please sign in to access this feature",
      });
    }
    try {
      return await this.feedbackService.submit(userId, feedbackRequest);
    } catch (err) {
      logger.error("Failed to submit assistant feedback", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to submit feedback",
      });
    }
  }

  /**
   * POST /v1/assistant/generate/content
   * Build one Made-for-You lesson from the learner's studied items. Refusals map to error
   * envelopes and charge nothing: no studied vocabulary is 409 `STUDIED_SET_EMPTY`, no quota
   * headroom is 429 `QUOTA_EXHAUSTED`, two Guardian rejections are 422 `CONTENT_REJECTED`, and a
   * gateway failure is 503.
   */
  @Post("generate/content")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async generateContent(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<GenerateContentEnvelope> {
    const generateRequest = parseGenerateContentBody(body);
    try {
      const data = await this.contentService.generate(generateRequest, buildAIUsageContext(req));
      return { success: true, data };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      if (err instanceof ContentStudiedSetEmptyError) {
        throw new ConflictException({
          code: err.code,
          message: err.message,
        });
      }
      if (err instanceof ContentQuotaExhaustedError) {
        throw new HttpException(
          {
            code: err.code,
            message: err.message,
            reason: err.reason,
            resetAt: err.resetAt,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (err instanceof ContentRejectedError) {
        throw new UnprocessableEntityException({
          code: err.code,
          message: err.message,
        });
      }
      if (err instanceof ContentGenerationError) {
        logger.warn("Made-for-you generation failed", err);
        throw new ServiceUnavailableException({
          code: "SERVICE_UNAVAILABLE",
          message: "Failed to generate content",
        });
      }
      logger.error("Failed to generate content", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to generate content",
      });
    }
  }

  /**
   * GET /v1/assistant/daily-plan
   * The rule-scheduled daily plan for the caller, with a cached one-line summary when one is available. A guest
   * gets the rule-only plan with no model call and no quota. A summary failure is not an error: the tasks return
   * with `summaryText: null`.
   */
  @Get("daily-plan")
  @UseGuards(OptionalAuthGuard)
  async dailyPlan(@Req() req: Request): Promise<ContentDailyPlanEnvelope> {
    try {
      const data = await this.dailyPlanService.getPlan(buildAIUsageContext(req));
      return { success: true, data };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      logger.error("Failed to load daily plan", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load daily plan",
      });
    }
  }

  /**
   * GET /v1/assistant/daily-steps
   * The daily step list for the caller (Epic 51 / Story 51-2): the steps of the run with fixed per-step estimates and
   * their sum. A guest gets the empty list with no read.
   */
  @Get("daily-steps")
  @UseGuards(OptionalAuthGuard)
  async dailyStepList(
    @Query("tzOffsetMinutes") rawOffset: unknown,
    @Req() req: Request,
  ): Promise<DailyStepListEnvelope> {
    const tzOffsetMinutes = parseDailyStepTzOffset(rawOffset);
    if (tzOffsetMinutes === null) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate daily step list: tzOffsetMinutes must be -840 to 840",
      });
    }
    try {
      const data = await this.dailyStepListService.getStepList(
        buildAIUsageContext(req),
        tzOffsetMinutes,
      );
      return { success: true, data };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      logger.error("Failed to load daily step list", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load daily step list",
      });
    }
  }
}
