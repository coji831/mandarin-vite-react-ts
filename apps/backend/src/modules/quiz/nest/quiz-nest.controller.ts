/**
 * @file apps/backend/src/modules/quiz/nest/quiz-nest.controller.ts
 * @description NestJS controller for the quiz module (Story 24-13 — Quiz +
 * + Progression Port). Same query/body/path parsing + string coercion, same
 * service delegation, same 2xx JSON (incl. the guest mock attempt/answer/
 * completion shapes), same 4xx/5xx `code`/`message` (the global 24-3
 * `AppExceptionFilter` serializes thrown `HttpException`s into the
 * `{ code, message, requestId }` envelope; `code`/`message` are byte-for-byte
 * equal to the previous surface's legacy `{ error, code }` body).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `GET  /v1/quiz/config`        → `@Get("config")`            → optionalAuth
 *   - `GET  /v1/quiz/questions`     → `@Get("questions")`         → optionalAuth
 *     (`type=comprehension` requires `passageId`; Story 35-11)
 *   - `POST /v1/quiz/attempts`      → `@Post("attempts")`         → optionalAuth
 *   - `POST /v1/quiz/attempts/:id/answers`  → `@Post("attempts/:id/answers")`  → optionalAuth
 *   - `PUT  /v1/quiz/attempts/:id/complete` → `@Put("attempts/:id/complete")`  → optionalAuth
 *   - `GET  /v1/quiz/attempts`      → `@Get("attempts")`          → requireAuth
 *   - `POST /v1/quiz/feedback`      → `@Post("feedback")`         → requireAuth
 *
 * (The sandhi-drill route lives on `SandhiDrillNestController` — 1:1 with the
 * Express `SandhiDrillController`.)
 *
 * Guard mapping:
 * the guest quiz SUBMIT surface (`config`, `questions`, `attempts` POST,
 * `attempts/:id/answers`, `attempts/:id/complete`) → the CALIBRATED
 * `OptionalAuthGuard` (24-5) — a guest proceeds with `req.userId` UNDEFINED
 * and the controller returns session-local mock shapes (no persistence, no
 * tracking — F6: guest → session-local/empty, never another user's rows, never
 * all-unlocked). `GET /v1/quiz/attempts` → `RequireAuthGuard` (registered
 * users only — a guest never reads persisted attempts) and `POST
 * /v1/quiz/feedback` → `RequireAuthGuard` (AI/vendor-cost generation is
 * registered-only per S11/P11 — guests never incur generation cost).
 *
 * Status-code parity: `@HttpCode(201)` on `createQuizAttempt` (Express
 * `res.status(201)`), `@HttpCode(200)` on `submitAnswer` + `generateFeedback`
 * (Nest's POST default is 201 — Express returns 200).
 *
 * Epic 26 practice formats (§26.4.1, §26.4.2): `cloze`,
 * `sentence-building`, `listening-dictation` and `tone-judgment` are created,
 * answered and completed through these same three routes for a REGISTERED
 * user. The answer payload the FE already sends — `{ questionIndex,
 * pinyinInput, selectedTone, correctPinyin, correctTone, category }` — is a
 * value convention on the existing `QuizAttemptAnswer` columns (no migration,
 * no new column) and `correct` stays server-derived in
 * `QuizService.submitAnswer`. `quizType` remains a pass-through string: the FE
 * union carries aliases with no BE strategy (`audio-to-pinyin`,
 * `audio-to-tone`), so the boundary cannot reject "unregistered" values
 * without breaking the FE. The guest branch is unchanged: still
 * `OptionalAuthGuard`, still mock shapes, still zero rows written.
 */

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import crypto from "node:crypto";
import type { IAIQuota } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import { areTonesEquivalent, normalizePinyinForComparison } from "@mandarin/shared-utils";
import { QuizService, SANDHI_DRILL_QUIZ_TYPE } from "../services/QuizService.js";
import { InvalidSandhiDrillResultError } from "../types/quiz-errors.js";
import { parseFailedItemFields } from "../validation/failed-item.js";
import {
  QuizAnswerValidationError,
  QuizAttemptForbiddenError,
  QuizAttemptNotFoundError,
} from "../types/quiz-errors.js";
import { AI_GATEWAY, AI_QUOTA, resolvePrompt, toQuotaHttpException } from "../../ai/index.js";
import type { IAIGateway } from "../../ai/index.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";

const logger = createLogger("QuizNestController");

/**
 * Validate the optional `responseMs` body field (Epic 32 / Story 32-5):
 * absent is valid; when present it must be a non-negative finite number.
 */
function parseOptionalResponseMs(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new BadRequestException({
      code: "VALIDATION_ERROR",
      message: "Failed to validate quiz completion",
    });
  }
  return value;
}

/**
 * NestJS controller for the quiz module (Story 24-13).
 */
@Controller("v1/quiz")
export class QuizNestController {
  constructor(
    @Inject(QuizService) private readonly quizService: QuizService,
    @Inject(AI_GATEWAY) private readonly aiGateway: IAIGateway,
    @Inject(AI_QUOTA) private readonly aiQuota: IAIQuota,
  ) {}

  /**
   * POST /v1/quiz/attempts
   * Create a quiz attempt. optionalAuth — a guest gets a session-local mock
   * attempt (201, no persistence, no tracking); a registered user persists the
   * attempt via QuizService. @HttpCode(201) mirrors the Express
   * `res.status(201).json(...)`.
   */
  @Post("attempts")
  @HttpCode(201)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async createQuizAttempt(
    @Body()
    body: {
      quizType?: string;
      phase?: number;
      metadata?: unknown;
      passageId?: string;
      score?: unknown;
      total?: unknown;
    },
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId;
    // A sandhi drill result (Epic 53 / Story 53-1) with both score and total is saved as a completed attempt.
    if (
      body.quizType === SANDHI_DRILL_QUIZ_TYPE &&
      body.score !== undefined &&
      body.total !== undefined &&
      userId
    ) {
      try {
        return await this.quizService.createSandhiDrillAttempt(userId, {
          score: body.score as number,
          total: body.total as number,
          metadata: body.metadata,
        });
      } catch (error) {
        if (error instanceof InvalidSandhiDrillResultError) {
          throw new BadRequestException({
            code: "VALIDATION_ERROR",
            message: "Failed to create quiz attempt",
          });
        }
        logger.error("Error creating sandhi drill attempt", error);
        throw new InternalServerErrorException({
          code: "INTERNAL_ERROR",
          message: "Failed to create quiz attempt",
        });
      }
    }
    try {
      if (!userId) {
        // Guest user — return mock attempt (no persistence, no tracking)
        return {
          id: crypto.randomUUID(),
          quizType: body.quizType,
          phase: body.phase ?? 1,
          totalScore: null,
          maxScore: null,
          passed: false,
          completedAt: null,
          createdAt: new Date().toISOString(),
          userId: null,
        };
      }
      const { quizType, phase, metadata, passageId } = body;
      // Mirror the Express any-typed `req.body.quizType` pass-through — the
      // service throws `quizType is required` on an undefined value (caught
      // below → 500 INTERNAL_ERROR, same as Express).
      const attempt = await this.quizService.createQuizAttempt(
        userId,
        quizType as string,
        phase,
        metadata,
        passageId,
      );
      return attempt;
    } catch (error) {
      logger.error("Error creating quiz attempt", error);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to create quiz attempt",
      });
    }
  }

  /**
   * POST /v1/quiz/attempts/:id/answers
   * Submit an answer to a quiz attempt. optionalAuth — a guest gets a
   * session-local mock answer (correctness computed locally, no persistence);
   * a registered user delegates to QuizService.
   */
  @Post("attempts/:id/answers")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async submitAnswer(
    @Param("id") idParam: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId;
    // Fail-fast boundary validation (Epic 35 / Story 35-4, D8): the optional
    // quiz-failure hints are all-or-neither, and `failedItemType` must be a
    // canonical `SRS_ITEM_TYPES` member. Legacy payloads (fields absent/null)
    // parse to `{}` and pass through unchanged.
    const failedItemFields = parseFailedItemFields(body ?? {});
    if (failedItemFields === null) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz answer",
      });
    }
    try {
      if (!userId) {
        // Guest user — return mock answer (no persistence)
        return {
          id: crypto.randomUUID(),
          attemptId: String(idParam),
          questionIndex: body.questionIndex,
          pinyinInput: body.pinyinInput,
          selectedTone: body.selectedTone,
          correctPinyin: body.correctPinyin,
          correctTone: body.correctTone,
          correct:
            normalizePinyinForComparison(body.pinyinInput as string) ===
              normalizePinyinForComparison(body.correctPinyin as string) &&
            areTonesEquivalent(body.selectedTone as number, body.correctTone as number),
          category: body.category,
          createdAt: new Date().toISOString(),
        };
      }
      const id = String(idParam);
      const payload = { ...body, ...failedItemFields };
      // Epic 35 / Story 35-4 review fix F1 (IDOR): thread the authenticated
      // caller so the service can reject an attempt owned by another user.
      const answer = await this.quizService.submitAnswer(id, payload as never, userId);
      return answer;
    } catch (error) {
      // Review fix F4: the service's defense-in-depth validation failure is a
      // 400, not a 500 carrying a VALIDATION_ERROR code.
      if (error instanceof QuizAnswerValidationError) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to validate quiz answer",
        });
      }
      if (error instanceof QuizAttemptNotFoundError) {
        throw new NotFoundException({
          code: "NOT_FOUND",
          message: "Failed to find quiz attempt",
        });
      }
      if (error instanceof QuizAttemptForbiddenError) {
        throw new ForbiddenException({
          code: "FORBIDDEN",
          message: "Failed to access quiz attempt",
        });
      }
      logger.error("Error submitting answer", error);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to submit answer",
      });
    }
  }

  /**
   * PUT /v1/quiz/attempts/:id/complete
   * Complete a quiz attempt and evaluate it against the strategy's pass
   * threshold. optionalAuth — a guest gets a session-local mock completion (no
   * pass signal, no persistence); a registered user delegates to QuizService
   * (which may advance the PhaseGate via ProgressionService on pass).
   *
   * Epic 35 / Story 35-11 review fix (r3): the authenticated caller is
   * threaded to the service so completing another user's attempt is rejected
   * (404 missing / 403 foreign — same guard and envelope as `submitAnswer`).
   */
  @Put("attempts/:id/complete")
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async completeQuizAttempt(
    @Param("id") idParam: string,
    @Body() body: { responseMs?: number } | undefined,
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId;
    const responseMs = parseOptionalResponseMs(body?.responseMs);
    try {
      if (!userId) {
        // Guest user — return mock completion (no persistence)
        return { totalScore: 0, maxScore: 0, passed: false, accuracy: 0 };
      }
      const id = String(idParam);
      const result = await this.quizService.completeQuizAttempt(id, responseMs, userId);
      return result;
    } catch (error) {
      if (error instanceof QuizAttemptNotFoundError) {
        throw new NotFoundException({
          code: "NOT_FOUND",
          message: "Failed to find quiz attempt",
        });
      }
      if (error instanceof QuizAttemptForbiddenError) {
        throw new ForbiddenException({
          code: "FORBIDDEN",
          message: "Failed to access quiz attempt",
        });
      }
      logger.error("Error completing quiz attempt", error);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to complete quiz attempt",
      });
    }
  }

  /**
   * GET /v1/quiz/attempts
   * Fetch a user's quiz attempts. requireAuth — a guest never reads persisted
   * attempts (rejected 401 AUTH_REQUIRED by the guard before the controller).
   * The `if (!userId)` empty-array branch is defense-in-depth mirroring the
   * Express controller structure (unreachable under the guard).
   */
  @Get("attempts")
  @UseGuards(RequireAuthGuard)
  async getQuizAttempts(@Req() req: Request): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest user — no tracking data
        return [];
      }
      const attempts = await this.quizService.getUserQuizAttempts(userId);
      return attempts;
    } catch (error) {
      logger.error("Error fetching quiz attempts", error);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to fetch quiz attempts",
      });
    }
  }

  /**
   * GET /v1/quiz/questions
   * Generate questions for a quiz type by delegating to the registered
   * strategy. optionalAuth — the strategy pool is shared/public content.
   *
   * Epic 35 / Story 35-11: `type=comprehension` requires a `passageId` query
   * param (fail-fast 400 when absent); the passage is the source of the
   * comprehension questions, including the typed question carrying
   * `answerMode` + `acceptedAnswers`.
   */
  @Get("questions")
  @UseGuards(OptionalAuthGuard)
  async getQuestions(
    @Query("type") typeQuery: unknown,
    @Query("count") countQuery: unknown,
    @Query("passageId") passageIdQuery: unknown,
    @Req() _req: Request,
  ): Promise<unknown> {
    const type = typeQuery === undefined ? "audio-to-pinyin-tone" : String(typeQuery);
    const count = countQuery === undefined ? "20" : String(countQuery);
    const passageId =
      passageIdQuery === undefined ? undefined : String(passageIdQuery).trim() || undefined;

    if (type === "comprehension" && !passageId) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate quiz questions",
      });
    }

    try {
      const questionCount = parseInt(count, 10);
      const questions = await this.quizService.generateQuestions(type, questionCount, passageId);
      return questions;
    } catch (err) {
      logger.error("Failed to generate questions", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to generate questions",
      });
    }
  }

  /**
   * GET /v1/quiz/config
   * Fetch the config for one quiz type (or all registered strategies when no
   * type is given). optionalAuth — public strategy metadata.
   */
  @Get("config")
  @UseGuards(OptionalAuthGuard)
  async getConfig(@Query("type") typeQuery: unknown): Promise<unknown> {
    try {
      const type = typeof typeQuery === "string" ? typeQuery : undefined;
      const config = await this.quizService.getQuizConfig(type || undefined);
      return config;
    } catch (err) {
      logger.error("Failed to get quiz config", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to get quiz config",
      });
    }
  }

  /**
   * POST /v1/quiz/feedback
   * Generate an AI-powered explanation for an incorrect quiz answer through
   * the shared `IAIGateway` + `quiz_feedback` prompt + `IAIQuota` (Epic 34 /
   * Story 34-6). requireAuth — AI/vendor-cost generation is registered-only
   * (S11/P11). @HttpCode(200) mirrors the previous surface's `res.json(...)`.
   */
  @Post("feedback")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async generateFeedback(
    @Body()
    body: {
      wordId?: string;
      userAnswer?: string;
      correctAnswer?: string;
      questionType?: string;
    },
    @Req() req: Request,
  ): Promise<unknown> {
    const { wordId, userAnswer, correctAnswer, questionType } = body ?? {};

    if (!wordId || !userAnswer || !correctAnswer || !questionType) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "wordId, userAnswer, correctAnswer, questionType are all required",
      });
    }

    const userId = req.userId as string | undefined;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_ERROR",
        message: "Failed to generate quiz feedback",
      });
    }

    const decision = await this.aiQuota.consume({ feature: "quiz_feedback", userId });
    if (!decision.allowed) {
      throw toQuotaHttpException(decision);
    }

    const prompt = resolvePrompt("quiz_feedback", {
      wordId,
      userAnswer,
      correctAnswer,
      questionType,
    });

    const result = await this.aiGateway.generate({
      task: "quiz_feedback",
      prompt,
      context: {
        surface: "quiz_feedback",
        userId,
        requestId: currentRequestId() ?? null,
      },
      timeoutMs: prompt.defaults.timeoutMs,
    });

    const raw = result.ok && result.data ? result.data.text : (result.fallbackText ?? "");
    const explanation = raw.trim().substring(0, 500);

    return { explanation, errorType: "ai_feedback" };
  }
}
