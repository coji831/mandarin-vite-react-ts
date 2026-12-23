/**
 * @file apps/backend/src/modules/review/nest/handwriting-nest.controller.ts
 * @description `POST /v1/study/handwriting/rate` (Epic 36 / Story 36-2;
 * `ROUTE_PATTERNS.studyHandwritingRate`).
 *
 * Guards: `RequireAuthGuard` (user-scoped write; guests get the existing 401)
 * then `RequireToneGateGuard` (BM-3, Epic 29: a learner who has not passed the
 * tone gate gets 403 `TONE_GATE_REQUIRED`).
 *
 * Errors: 400 `VALIDATION_ERROR` (body), 403 `HANDWRITING_SUPPRESSED`
 * (`fast_casual` track), 422 `INVALID_SYLLABUS_OR_SUBSET` (non-subset
 * character, or word containing one), 500 `UPDATE_FAILED`.
 */
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  UnauthorizedException,
  UnprocessableEntityException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireToneGateGuard } from "../../../nest/guards/require-tone-gate.guard.js";
import { ReleaseFlagGuard, RequireReleaseFlag } from "../../release-flags/index.js";
import {
  HANDWRITING_ITEM_TYPES,
  HANDWRITING_MODES,
  HANDWRITING_SELF_GRADES,
  HandwritingRatingService,
  HandwritingSuppressedError,
  InvalidHandwritingSubsetError,
  type HandwritingRateInput,
} from "../services/HandwritingRatingService.js";

const logger = createLogger("HandwritingNestController");

function invalidBody(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Failed to validate handwriting rating",
  });
}

function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

/** Fail-fast body validation at the controller boundary. */
export function parseHandwritingRateBody(body: unknown): HandwritingRateInput {
  if (typeof body !== "object" || body === null) throw invalidBody();
  const { itemType, itemId, mode, self_grade } = body as Record<string, unknown>;
  if (
    !isOneOf(HANDWRITING_ITEM_TYPES, itemType) ||
    typeof itemId !== "string" ||
    itemId.trim() === "" ||
    !isOneOf(HANDWRITING_MODES, mode) ||
    !isOneOf(HANDWRITING_SELF_GRADES, self_grade)
  ) {
    throw invalidBody();
  }
  return { itemType, itemId, mode, self_grade };
}

@Controller("v1/study/handwriting")
export class HandwritingNestController {
  constructor(
    @Inject(HandwritingRatingService)
    private readonly handwritingRatingService: HandwritingRatingService,
  ) {}

  @Post("rate")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard, ReleaseFlagGuard, RequireToneGateGuard)
  @RequireReleaseFlag("writing_surface_enabled")
  async rate(@Body() body: unknown, @Req() req: Request): Promise<unknown> {
    const userId = req.userId as string;
    if (!userId) {
      throw new UnauthorizedException({ code: "AUTH_ERROR", message: "Authentication required" });
    }
    const input = parseHandwritingRateBody(body);

    try {
      return await this.handwritingRatingService.rate(userId, input);
    } catch (error) {
      if (error instanceof HandwritingSuppressedError) {
        throw new ForbiddenException({
          code: "HANDWRITING_SUPPRESSED",
          message: ERROR_MESSAGES.HANDWRITING_SUPPRESSED,
        });
      }
      if (error instanceof InvalidHandwritingSubsetError) {
        throw new UnprocessableEntityException({
          code: "INVALID_SYLLABUS_OR_SUBSET",
          message: ERROR_MESSAGES.INVALID_SYLLABUS_OR_SUBSET,
        });
      }
      logger.error("Error rating handwriting", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to rate handwriting",
      });
    }
  }
}
