/**
 * @file apps/backend/src/modules/study/nest/study-nest.controller.ts
 * @description NestJS controller for the study module (Epic 35 / Story 35-5).
 *
 * Route (`ROUTE_PATTERNS.studyQueue`):
 *   - `GET /v1/study/queue?limit=` with
 *     `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`. Registered
 *     learners need `PhaseGate.toneGatePassed === true`; guests need the
 *     server-signed HttpOnly `toneGateToken` cookie — otherwise 403
 *     `TONE_GATE_REQUIRED`.
 *
 * Fail-fast at the controller boundary: `limit` defaults to 20 and must be an
 * integer in 10–50, else 400 `VALIDATION_ERROR`. Unexpected failures map to
 * 500 `LOAD_FAILED`. Both serialize through the global `AppExceptionFilter`
 * into the `{ code, message, requestId }` envelope.
 */
import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  InternalServerErrorException,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type { StudyQueueResponse } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { RequireToneGateGuard } from "../../../nest/guards/require-tone-gate.guard.js";
import { StudyQueueService } from "../services/StudyQueueService.js";
import type { StudyQueueIdentity } from "../types/index.js";

const logger = createLogger("StudyNestController");

export const STUDY_QUEUE_DEFAULT_LIMIT = 20;
export const STUDY_QUEUE_MIN_LIMIT = 10;
export const STUDY_QUEUE_MAX_LIMIT = 50;

function invalidLimit(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Failed to validate study queue limit",
  });
}

/**
 * Parse and validate the optional `limit` query parameter: default 20, integer
 * range 10–50 inclusive; anything else is a fail-fast 400 `VALIDATION_ERROR`.
 */
export function parseStudyQueueLimit(raw: unknown): number {
  if (raw === undefined) return STUDY_QUEUE_DEFAULT_LIMIT;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    throw invalidLimit();
  }
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < STUDY_QUEUE_MIN_LIMIT || limit > STUDY_QUEUE_MAX_LIMIT) {
    throw invalidLimit();
  }
  return limit;
}

@Controller("v1/study")
export class StudyNestController {
  constructor(@Inject(StudyQueueService) private readonly studyQueueService: StudyQueueService) {}

  /** GET /v1/study/queue — guarded by OptionalAuthGuard + RequireToneGateGuard. */
  @Get("queue")
  @UseGuards(OptionalAuthGuard, RequireToneGateGuard)
  async getQueue(
    @Query("limit") limitQuery: unknown,
    @Req() req: Request,
  ): Promise<StudyQueueResponse> {
    const limit = parseStudyQueueLimit(limitQuery);
    const identity: StudyQueueIdentity | null = req.userId ? { userId: req.userId } : null;

    try {
      return await this.studyQueueService.getQueue(identity, limit);
    } catch (error) {
      logger.error("Failed to load study queue", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load study queue",
      });
    }
  }
}
