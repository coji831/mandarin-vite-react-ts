/**
 * @file apps/backend/src/modules/exam-prep/nest/exam-prep-nest.controller.ts
 * @description NestJS controller for HSK mock exams (Epic 46 / Story 46-4).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `examPrepMockStart`  — `POST /v1/exam-prep/mocks/start` `{ level, part, seed? }`; public, stateless.
 *   - `examPrepMockSubmit` — `POST /v1/exam-prep/mocks/submit` `{ level, part, seed, answers }`;
 *     `OptionalAuthGuard`: a registered user's score is persisted (Story 46-5), a guest's is returned
 *     and nothing is written. A failed write still returns the score with `persistence.retryable`.
 *   - `examPrepAttempts`   — `GET /v1/exam-prep/attempts`; `RequireAuthGuard` (guest 401), the user's history.
 *   - `examPrepSummaries`  — `POST /v1/exam-prep/summaries` `{ level, part, seed, answers }`; `OptionalAuthGuard`:
 *     a user gets the Guardian-validated LLM summary under `IAIQuota`, a guest the deterministic one (Story 46-8).
 *
 * Responses use the `{ success, data }` envelope. Invalid input fails fast with 400
 * `VALIDATION_ERROR`; a part with no authored items is a 404 `NOT_FOUND` empty state; other
 * failures are 500 `INTERNAL_ERROR`. All errors carry `"Failed to {action} {resource}"` and are
 * serialized by `AppExceptionFilter` into `{ code, message, requestId }`.
 */
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  Get,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { createLogger } from "../../../shared/utils/logger.js";
import { ExamAttemptService } from "../services/ExamAttemptService.js";
import { predictScores } from "../services/score-prediction.js";
import { ExamMockService } from "../services/ExamMockService.js";
import { ExamSummaryService } from "../services/ExamSummaryService.js";
import {
  EXAM_LEVELS,
  EXAM_PARTS,
  ExamAnswerError,
  ExamPartEmptyError,
  type ExamAttemptView,
  type ExamPart,
  type ExamPersistence,
  type ExamSummary,
  type MockAnswer,
  type MockExamView,
  type MockScore,
  type PredictionAttempt,
  type ScorePrediction,
  MAX_GUEST_ATTEMPTS,
} from "../types/index.js";

const logger = createLogger("ExamPrepNestController");

/** A guest score is session-local: nothing is written and there is nothing to retry. */
const GUEST_PERSISTENCE: ExamPersistence = { saved: false, retryable: false };

const MAX_ANSWERS = 200;
const MAX_SEED = 0xffffffff;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validationError(message: string): BadRequestException {
  return new BadRequestException({ code: "VALIDATION_ERROR", message });
}

function parseLevel(value: unknown, message: string): number {
  if (typeof value !== "number" || !(EXAM_LEVELS as readonly number[]).includes(value)) {
    throw validationError(message);
  }
  return value;
}

function parsePart(value: unknown, message: string): ExamPart {
  if (typeof value !== "string" || !(EXAM_PARTS as readonly string[]).includes(value)) {
    throw validationError(message);
  }
  return value as ExamPart;
}

function parseSeed(value: unknown, message: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_SEED) {
    throw validationError(message);
  }
  return value;
}

function parseAnswers(value: unknown, message: string): MockAnswer[] {
  if (!Array.isArray(value) || value.length > MAX_ANSWERS) throw validationError(message);
  return value.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.itemId !== "string" ||
      entry.itemId.length === 0 ||
      typeof entry.optionId !== "string" ||
      entry.optionId.length === 0
    ) {
      throw validationError(message);
    }
    return { itemId: entry.itemId, optionId: entry.optionId };
  });
}

function parseGuestAttempts(value: unknown, message: string): PredictionAttempt[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_GUEST_ATTEMPTS) throw validationError(message);
  return value.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.score !== "number" ||
      typeof entry.total !== "number" ||
      typeof entry.completedAt !== "string"
    ) {
      throw validationError(message);
    }
    return {
      part: parsePart(entry.part, message),
      score: entry.score,
      total: entry.total,
      completedAt: entry.completedAt,
    };
  });
}

@Controller("v1/exam-prep")
export class ExamPrepNestController {
  constructor(
    @Inject(ExamMockService) private readonly examMockService: ExamMockService,
    @Inject(ExamAttemptService) private readonly attempts: ExamAttemptService,
    @Inject(ExamSummaryService) private readonly summaries: ExamSummaryService,
  ) {}

  /** POST /v1/exam-prep/mocks/start — assemble a mock for one `{level, part}`. */
  @Post("mocks/start")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async start(@Body() body: unknown): Promise<{ success: true; data: MockExamView }> {
    const message = "Failed to start mock exam";
    if (!isRecord(body)) throw validationError(message);
    const level = parseLevel(body.level, message);
    const part = parsePart(body.part, message);
    const seed = body.seed === undefined ? undefined : parseSeed(body.seed, message);

    try {
      const data = await this.examMockService.startMock({
        level,
        part,
        seed,
      });
      return { success: true, data };
    } catch (error) {
      if (error instanceof ExamPartEmptyError) {
        throw new NotFoundException({ code: "NOT_FOUND", message });
      }
      logger.error(message, error);
      throw new InternalServerErrorException({ code: "INTERNAL_ERROR", message });
    }
  }

  /** POST /v1/exam-prep/mocks/submit — score answers; persisted for a registered user only. */
  @Post("mocks/submit")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async submit(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: MockScore & { persistence: ExamPersistence } }> {
    const message = "Failed to submit mock exam";
    if (!isRecord(body)) throw validationError(message);
    const level = parseLevel(body.level, message);
    const part = parsePart(body.part, message);
    const seed = parseSeed(body.seed, message);
    const answers = parseAnswers(body.answers, message);

    try {
      const score = await this.examMockService.submitMock({ level, part, seed, answers });
      const userId = req.userId;
      const persistence: ExamPersistence = userId
        ? await this.attempts.record(userId, score)
        : GUEST_PERSISTENCE;
      return { success: true, data: { ...score, persistence } };
    } catch (error) {
      if (error instanceof ExamAnswerError) throw validationError(message);
      if (error instanceof ExamPartEmptyError) {
        throw new NotFoundException({ code: "NOT_FOUND", message });
      }
      logger.error(message, error);
      throw new InternalServerErrorException({ code: "INTERNAL_ERROR", message });
    }
  }

  /** GET /v1/exam-prep/attempts — the signed-in learner's mock history, newest first. */
  @Get("attempts")
  @UseGuards(RequireAuthGuard)
  async history(@Req() req: Request): Promise<{ success: true; data: ExamAttemptView[] }> {
    const message = "Failed to load exam history";
    const userId = req.userId;
    if (!userId) {
      throw new UnauthorizedException({
        code: "AUTH_REQUIRED",
        message: "Please sign in to access this feature",
      });
    }
    try {
      return { success: true, data: await this.attempts.history(userId) };
    } catch (error) {
      logger.error(message, error);
      throw new InternalServerErrorException({ code: "INTERNAL_ERROR", message });
    }
  }

  /** POST /v1/exam-prep/predictions � per-part prediction from the latest completed mock. */
  @Post("predictions")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async predict(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: ScorePrediction }> {
    const message = "Failed to predict exam score";
    if (!isRecord(body)) throw validationError(message);
    const level = parseLevel(body.level, message);
    const guestAttempts = parseGuestAttempts(body.attempts, message);

    try {
      const userId = req.userId;
      const data = userId
        ? await this.attempts.predict(userId, level)
        : predictScores(level, guestAttempts);
      return { success: true, data };
    } catch (error) {
      logger.error(message, error);
      throw new InternalServerErrorException({ code: "INTERNAL_ERROR", message });
    }
  }

  /** POST /v1/exam-prep/summaries — written summary of a scored mock; nothing is persisted. */
  @Post("summaries")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async summarize(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<{ success: true; data: ExamSummary }> {
    const message = "Failed to summarize exam result";
    if (!isRecord(body)) throw validationError(message);
    const level = parseLevel(body.level, message);
    const part = parsePart(body.part, message);
    const seed = parseSeed(body.seed, message);
    const answers = parseAnswers(body.answers, message);

    try {
      const score = await this.examMockService.submitMock({ level, part, seed, answers });
      const userId = req.userId;
      const data = userId
        ? await this.summaries.summarizeForUser(score, userId)
        : this.summaries.summarizeForGuest(score);
      return { success: true, data };
    } catch (error) {
      if (error instanceof ExamAnswerError) throw validationError(message);
      if (error instanceof ExamPartEmptyError) {
        throw new NotFoundException({ code: "NOT_FOUND", message });
      }
      logger.error(message, error);
      throw new InternalServerErrorException({ code: "INTERNAL_ERROR", message });
    }
  }
}
