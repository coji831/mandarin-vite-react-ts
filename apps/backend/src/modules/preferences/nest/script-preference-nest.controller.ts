/**
 * @file apps/backend/src/modules/preferences/nest/script-preference-nest.controller.ts
 * @description NestJS controller for the learner's display script (Epic 49 / Story 49-2).
 *
 * Routes (ROUTE_PATTERNS.preferencesScript):
 *   - `GET /v1/preferences/script` -> `@UseGuards(RequireAuthGuard)`. Returns `{ script }`; a learner with nothing
 *     stored reads as `simplified`.
 *   - `PUT /v1/preferences/script` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Saves the choice; any
 *     body other than `{ script: "simplified" | "traditional" }` is 400 `VALIDATION_ERROR`.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs (guests keep the choice in the browser, D9).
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
import type { ScriptPreference, ScriptPreferenceEnvelope } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { ScriptPreferenceService } from "../services/ScriptPreferenceService.js";
import { SCRIPT_PREFERENCES, isScriptPreference } from "../types/script-preference.js";

const logger = createLogger("ScriptPreferenceNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save script preference: ${detail}`,
  });
}

/** Returns the validated script, or throws a 400 naming what is wrong. */
function parseUpdateBody(body: unknown): ScriptPreference {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find((key) => key !== "script");
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { script } = body as { script?: unknown };
  if (!isScriptPreference(script)) {
    throw invalid(`script must be one of ${SCRIPT_PREFERENCES.join(", ")}`);
  }
  return script;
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
export class ScriptPreferenceNestController {
  constructor(@Inject(ScriptPreferenceService) private readonly service: ScriptPreferenceService) {}

  /** GET /v1/preferences/script: the caller's display script. */
  @Get("script")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<ScriptPreferenceEnvelope> {
    const userId = requireUserId(req, "Failed to load script preference");
    try {
      return { success: true, data: await this.service.get(userId) };
    } catch (err) {
      logger.error("Failed to load script preference", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load script preference",
      });
    }
  }

  /** PUT /v1/preferences/script: saves the caller's display script. */
  @Put("script")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<ScriptPreferenceEnvelope> {
    const script = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save script preference");
    try {
      return { success: true, data: await this.service.set(userId, script) };
    } catch (err) {
      logger.error("Failed to save script preference", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save script preference",
      });
    }
  }
}
