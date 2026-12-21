/**
 * @file apps/backend/src/modules/exam-prep/nest/exam-prep-nest.controller.ts
 * @description NestJS controller for HSK mock exams (Epic 46 / Story 46-4).
 *
 * Routes (ROUTE_PATTERNS), both public and stateless (guests and users get the same mock, nothing
 * is persisted, no identity is read):
 *   - `examPrepMockStart`  — `POST /v1/exam-prep/mocks/start` `{ level, part, seed? }`
 *   - `examPrepMockSubmit` — `POST /v1/exam-prep/mocks/submit` `{ level, part, seed, answers }`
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
  Post,
} from "@nestjs/common";
import { createLogger } from "../../../shared/utils/logger.js";
import { ExamMockService } from "../services/ExamMockService.js";
import {
  EXAM_LEVELS,
  EXAM_PARTS,
  ExamAnswerError,
  ExamPartEmptyError,
  type ExamPart,
  type MockAnswer,
  type MockExamView,
  type MockScore,
} from "../types/index.js";

const logger = createLogger("ExamPrepNestController");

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

@Controller("v1/exam-prep/mocks")
export class ExamPrepNestController {
  constructor(@Inject(ExamMockService) private readonly examMockService: ExamMockService) {}

  /** POST /v1/exam-prep/mocks/start — assemble a mock for one `{level, part}`. */
  @Post("start")
  @HttpCode(200)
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

  /** POST /v1/exam-prep/mocks/submit — score answers; nothing is persisted. */
  @Post("submit")
  @HttpCode(200)
  async submit(@Body() body: unknown): Promise<{ success: true; data: MockScore }> {
    const message = "Failed to submit mock exam";
    if (!isRecord(body)) throw validationError(message);
    const level = parseLevel(body.level, message);
    const part = parsePart(body.part, message);
    const seed = parseSeed(body.seed, message);
    const answers = parseAnswers(body.answers, message);

    try {
      const data = await this.examMockService.submitMock({ level, part, seed, answers });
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
