/**
 * @file apps/backend/src/modules/preferences/nest/first-run-preference-nest.controller.ts
 * @description NestJS controller for the first-visit skipped steps (Epic 52 / Story 52-2).
 *
 * Routes (ROUTE_PATTERNS.preferencesFirstRun):
 *   - `GET /v1/preferences/first-run` -> `RequireAuthGuard`. Returns `{ startSkipped, toneCheckSkipped }`.
 *   - `PUT /v1/preferences/first-run` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Body is exactly
 *     `{ step: "start" | "toneCheck", skipped: boolean }`; any other shape is 400 `VALIDATION_ERROR`. Returns the state.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs.
 */
import {
  BadRequestException,
  Body,
  Controller,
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
import type { FirstRunState, FirstRunUpdate } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { FirstRunPreferenceService } from "../services/FirstRunPreferenceService.js";
import { FIRST_RUN_STEP_VALUES, isFirstRunStep } from "../types/first-run-preference.js";

const logger = createLogger("FirstRunPreferenceNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save first-run preference: ${detail}`,
  });
}

/** Returns the validated update, or throws a 400 naming what is wrong. */
function parseUpdateBody(body: unknown): FirstRunUpdate {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find((key) => key !== "step" && key !== "skipped");
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { step, skipped } = body as { step?: unknown; skipped?: unknown };
  if (!isFirstRunStep(step)) {
    throw invalid(`step must be one of ${FIRST_RUN_STEP_VALUES.join(", ")}`);
  }
  if (typeof skipped !== "boolean") {
    throw invalid("skipped must be a boolean");
  }
  return { step, skipped };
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

@Controller("v1/preferences")
export class FirstRunPreferenceNestController {
  constructor(
    @Inject(FirstRunPreferenceService) private readonly service: FirstRunPreferenceService,
  ) {}

  /** GET /v1/preferences/first-run: the caller's skipped steps. */
  @Get("first-run")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<FirstRunState> {
    const userId = requireUserId(req, "Failed to load first-run preference");
    try {
      return await this.service.get(userId);
    } catch (err) {
      logger.error("Failed to load first-run preference", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load first-run preference",
      });
    }
  }

  /** PUT /v1/preferences/first-run: sets or clears one step's skip. */
  @Put("first-run")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<FirstRunState> {
    const update = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save first-run preference");
    try {
      return await this.service.set(userId, update);
    } catch (err) {
      logger.error("Failed to save first-run preference", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save first-run preference",
      });
    }
  }
}
