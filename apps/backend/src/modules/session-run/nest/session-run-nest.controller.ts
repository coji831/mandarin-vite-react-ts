/**
 * @file apps/backend/src/modules/session-run/nest/session-run-nest.controller.ts
 * @description NestJS controller for the signed-in learner's saved daily run (Epic 51 / Story 51-9).
 *
 * Routes (ROUTE_PATTERNS.sessionRun):
 *   - `GET /v1/session/run` -> `RequireAuthGuard`. Returns `{ run }`; `run` is null when nothing is saved.
 *   - `PUT /v1/session/run` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Saves the position; any body other than
 *     `{ itemIndex: 0..999, step: <a saveable run step> }` is 400 `VALIDATION_ERROR`.
 *   - `DELETE /v1/session/run` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Clears the saved run.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs (a guest run is in memory only).
 */
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Put,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type { SessionRunEnvelope, SessionRunUpdate } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { SessionRunService } from "../services/SessionRunService.js";
import {
  MAX_SAVED_ITEM_INDEX,
  SAVEABLE_RUN_STEPS,
  isItemIndex,
  parseRunState,
  isSaveableStep,
} from "../types/session-run.js";

const logger = createLogger("SessionRunNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save session run: ${detail}`,
  });
}

/** Returns the validated position, or throws a 400 naming what is wrong. */
function parseUpdateBody(body: unknown): SessionRunUpdate {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find(
    (key) => key !== "itemIndex" && key !== "step" && key !== "state",
  );
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { itemIndex, step, state } = body as {
    itemIndex?: unknown;
    step?: unknown;
    state?: unknown;
  };
  if (!isItemIndex(itemIndex)) {
    throw invalid(`itemIndex must be an integer from 0 to ${MAX_SAVED_ITEM_INDEX}`);
  }
  if (!isSaveableStep(step)) {
    throw invalid(`step must be one of ${SAVEABLE_RUN_STEPS.join(", ")}`);
  }
  const parsed = parseRunState(state);
  if (parsed === null) {
    throw invalid("state is not a valid run state");
  }
  return { itemIndex, step, state: parsed };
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

@Controller("v1/session")
export class SessionRunNestController {
  constructor(@Inject(SessionRunService) private readonly service: SessionRunService) {}

  /** GET /v1/session/run: the caller's saved run, or null. */
  @Get("run")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<SessionRunEnvelope> {
    const userId = requireUserId(req, "Failed to load session run");
    try {
      return { success: true, data: await this.service.get(userId) };
    } catch (err) {
      logger.error("Failed to load session run", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load session run",
      });
    }
  }

  /** PUT /v1/session/run: saves the caller's position. */
  @Put("run")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<SessionRunEnvelope> {
    const update = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save session run");
    try {
      return { success: true, data: await this.service.save(userId, update) };
    } catch (err) {
      logger.error("Failed to save session run", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save session run",
      });
    }
  }

  /** DELETE /v1/session/run: clears the caller's saved run. */
  @Delete("run")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async clear(@Req() req: Request): Promise<SessionRunEnvelope> {
    const userId = requireUserId(req, "Failed to clear session run");
    try {
      return { success: true, data: await this.service.clear(userId) };
    } catch (err) {
      logger.error("Failed to clear session run", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to clear session run",
      });
    }
  }
}
