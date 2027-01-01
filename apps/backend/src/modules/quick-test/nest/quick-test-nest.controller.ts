/**
 * @file apps/backend/src/modules/quick-test/nest/quick-test-nest.controller.ts
 * @description NestJS controller for the quick test (Epic 55 / Story 55-6).
 *
 * Routes (ROUTE_PATTERNS.quickTest*):
 *   - `GET /v1/quick-test/questions` -> public. Returns the ten questions without the answer key (guests included).
 *   - `GET /v1/quick-test/last` -> `RequireAuthGuard`. `{ markedCount }`: the words an undo would unmark now.
 *   - `POST /v1/quick-test/submit` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Body is
 *     `{ answers: [{ questionId, optionId }] }`; any other shape is 400 `VALIDATION_ERROR`. Marks the correct words known.
 *   - `POST /v1/quick-test/undo` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Reverses the last submit only; 404
 *     `NOT_FOUND` when there is no submit to undo.
 *
 * A guest gets 401 `AUTH_REQUIRED` on submit and undo before the handler runs; guest marks stay on the device.
 */
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type {
  QuickTestAnswer,
  QuickTestLastEnvelope,
  QuickTestQuestionsEnvelope,
  QuickTestSubmitEnvelope,
  QuickTestUndoEnvelope,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { QuickTestService } from "../services/QuickTestService.js";
import { QuickTestInputError, QuickTestNothingToUndoError } from "../types/quick-test.js";

const logger = createLogger("QuickTestNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to submit quick test: ${detail}`,
  });
}

/** Returns the submitted answers, or throws a 400 naming what is wrong with the body. */
function parseSubmitBody(body: unknown): QuickTestAnswer[] {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find((key) => key !== "answers");
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { answers } = body as { answers?: unknown };
  if (!Array.isArray(answers) || answers.length === 0) {
    throw invalid("answers must be a non-empty array");
  }
  return answers.map((entry, index) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw invalid(`answers[${index}] must be an object`);
    }
    const { questionId, optionId } = entry as { questionId?: unknown; optionId?: unknown };
    if (typeof questionId !== "string" || questionId === "") {
      throw invalid(`answers[${index}].questionId must be a non-empty string`);
    }
    if (typeof optionId !== "string" || optionId === "") {
      throw invalid(`answers[${index}].optionId must be a non-empty string`);
    }
    return { questionId, optionId };
  });
}

function requireUserId(req: Request, message: string): string {
  const userId = req.userId as string | undefined;
  if (!userId) {
    throw new UnauthorizedException({
      code: "AUTH_REQUIRED",
      message,
    });
  }
  return userId;
}

@Controller("v1/quick-test")
export class QuickTestNestController {
  constructor(@Inject(QuickTestService) private readonly service: QuickTestService) {}

  /** GET /v1/quick-test/questions: the ten questions, public. */
  @Get("questions")
  async questions(): Promise<QuickTestQuestionsEnvelope> {
    try {
      return { success: true, data: await this.service.listQuestions() };
    } catch (err) {
      logger.error("Failed to load quick test questions", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load quick test questions",
      });
    }
  }

  /** POST /v1/quick-test/submit: grades the answers and marks the correct words known. */
  @Post("submit")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async submit(@Body() body: unknown, @Req() req: Request): Promise<QuickTestSubmitEnvelope> {
    const answers = parseSubmitBody(body);
    const userId = requireUserId(req, "Failed to submit quick test");
    try {
      return { success: true, data: await this.service.submit(userId, answers) };
    } catch (err) {
      if (err instanceof QuickTestInputError) {
        throw new BadRequestException({ code: "VALIDATION_ERROR", message: err.message });
      }
      logger.error("Failed to submit quick test", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to submit quick test",
      });
    }
  }

  /** GET /v1/quick-test/last: how many words the learner can still undo. */
  @Get("last")
  @UseGuards(RequireAuthGuard)
  async last(@Req() req: Request): Promise<QuickTestLastEnvelope> {
    const userId = requireUserId(req, "Failed to load quick test submit");
    try {
      return { success: true, data: await this.service.lastSubmit(userId) };
    } catch (err) {
      logger.error("Failed to load quick test submit", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load quick test submit",
      });
    }
  }

  /** POST /v1/quick-test/undo: reverses the learner's last submit. */
  @Post("undo")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async undo(@Req() req: Request): Promise<QuickTestUndoEnvelope> {
    const userId = requireUserId(req, "Failed to undo quick test");
    try {
      return { success: true, data: await this.service.undoLast(userId) };
    } catch (err) {
      if (err instanceof QuickTestNothingToUndoError) {
        throw new NotFoundException({ code: "NOT_FOUND", message: err.message });
      }
      logger.error("Failed to undo quick test", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to undo quick test",
      });
    }
  }
}
