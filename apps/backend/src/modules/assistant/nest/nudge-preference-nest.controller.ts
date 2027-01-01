/**
 * @file apps/backend/src/modules/assistant/nest/nudge-preference-nest.controller.ts
 * @description NestJS controller for the learner's practice-nudge preference (Epic 46 / Story 46-1).
 *
 * Routes (ROUTE_PATTERNS.assistantNudgePreference):
 *   - `GET /v1/assistant/nudge-preference` → `@UseGuards(RequireAuthGuard)`. Returns `{ optedIn, timeZone }`; a
 *     learner with no row is `{ optedIn: false, timeZone: null }`.
 *   - `PUT /v1/assistant/nudge-preference` → `@UseGuards(RequireAuthGuard)`. Saves the choice; an invalid IANA
 *     timezone is 400 `VALIDATION_ERROR`.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs, so no guest-keyed row exists (BM L1). Messages use
 * "Failed to {action} {resource}".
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
import type { NudgePreferenceEnvelope, NudgePreferenceUpdate } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { NudgePreferenceService } from "../services/NudgePreferenceService.js";
import { NUDGE_TIME_ZONE_MAX_LENGTH, isValidIanaTimeZone } from "../types/nudge-preference.js";

const logger = createLogger("NudgePreferenceNestController");

const UPDATE_ALLOWED_KEYS: ReadonlySet<string> = new Set(["optedIn", "timeZone"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save nudge preference: ${detail}`,
  });
}

/** Returns the validated update, or throws a 400 naming the first invalid field. */
function parseUpdateBody(body: unknown): NudgePreferenceUpdate {
  if (!isPlainObject(body)) {
    throw invalid("body must be an object");
  }
  for (const key of Object.keys(body)) {
    if (!UPDATE_ALLOWED_KEYS.has(key)) {
      throw invalid(`unknown field "${key}"`);
    }
  }
  const { optedIn, timeZone } = body;
  if (typeof optedIn !== "boolean") {
    throw invalid("optedIn must be a boolean");
  }
  if (timeZone === undefined || timeZone === null) {
    return timeZone === null ? { optedIn, timeZone: null } : { optedIn };
  }
  if (typeof timeZone !== "string" || !isValidIanaTimeZone(timeZone)) {
    throw invalid(
      `timeZone must be an IANA zone name of ${NUDGE_TIME_ZONE_MAX_LENGTH} characters or fewer`,
    );
  }
  return { optedIn, timeZone };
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

@Controller("v1/assistant")
export class NudgePreferenceNestController {
  constructor(@Inject(NudgePreferenceService) private readonly service: NudgePreferenceService) {}

  /** GET /v1/assistant/nudge-preference: the caller's stored choice, opted out when none exists. */
  @Get("nudge-preference")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<NudgePreferenceEnvelope> {
    const userId = requireUserId(req, "Failed to load nudge preference");
    try {
      return { success: true, data: await this.service.get(userId) };
    } catch (err) {
      logger.error("Failed to load nudge preference", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load nudge preference",
      });
    }
  }

  /** PUT /v1/assistant/nudge-preference: saves opt-in and, when sent, the IANA timezone. */
  @Put("nudge-preference")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<NudgePreferenceEnvelope> {
    const update = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save nudge preference");
    try {
      return { success: true, data: await this.service.set(userId, update) };
    } catch (err) {
      logger.error("Failed to save nudge preference", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save nudge preference",
      });
    }
  }
}
