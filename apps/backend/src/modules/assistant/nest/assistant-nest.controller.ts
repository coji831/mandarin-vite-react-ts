/**
 * @file apps/backend/src/modules/assistant/nest/assistant-nest.controller.ts
 * @description NestJS controller for the assistant surface (Epic 42 / Story 42-6, D3, D4).
 *
 * Routes (ROUTE_PATTERNS.assistantExplain / assistantFeedback):
 *   - `POST /v1/assistant/explain`   → `@UseGuards(OptionalAuthGuard)`. Guests read the cache and
 *     shared rows first and generate under the demo quota (AC5); the actor comes from
 *     `buildAIUsageContext(req)`.
 *   - `POST /v1/assistant/feedback`  → `@UseGuards(RequireAuthGuard)`. Authenticated only: a guest
 *     gets 401 `AUTH_REQUIRED` before the handler runs, so guests never write (D4).
 *
 * Input is validated here at the boundary (fail-fast). Error bodies follow the global
 * `AppExceptionFilter` envelope `{ code, message, requestId }`; messages use "Failed to {action}
 * {resource}".
 */

import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpException,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { HSK_LEVELS } from "@mandarin/shared-constants";
import type {
  ExplainRequest,
  ExplainResponse,
  FeedbackRequest,
  FeedbackResponse,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { buildAIUsageContext } from "../../ai/index.js";
import { ExplainService } from "../services/ExplainService.js";
import { AssistantFeedbackService } from "../services/AssistantFeedbackService.js";
import { ExplainGenerationError } from "../types/explain.js";
import { FEEDBACK_EXPLAIN_ID_MAX_LENGTH, FEEDBACK_NOTE_MAX_LENGTH } from "../types/feedback.js";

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

@Controller("v1/assistant")
export class AssistantNestController {
  constructor(
    @Inject(ExplainService) private readonly explainService: ExplainService,
    @Inject(AssistantFeedbackService) private readonly feedbackService: AssistantFeedbackService,
  ) {}

  /**
   * POST /v1/assistant/explain
   * Explain one content item through the cache-first chain. A quota refusal is a structured
   * `quota_exhausted` status with HTTP 200 (no generation, nothing consumed); a generation
   * failure maps to 503.
   */
  @Post("explain")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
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
  @UseGuards(RequireAuthGuard)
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
}
