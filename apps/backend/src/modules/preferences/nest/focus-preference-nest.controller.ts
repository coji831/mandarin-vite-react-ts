/**
 * @file apps/backend/src/modules/preferences/nest/focus-preference-nest.controller.ts
 * @description NestJS controller for the learner's focus, everyday or HSK (Epic 51 / Story 51-1).
 *
 * Routes (ROUTE_PATTERNS.preferencesFocus):
 *   - `GET /v1/preferences/focus` -> `@UseGuards(RequireAuthGuard)`. Returns `{ focus }`; nothing stored reads as `everyday`.
 *   - `PUT /v1/preferences/focus` -> `RequireAuthGuard` and `DenyAdminStudyWriteGuard`. Saves the choice; any body other
 *     than `{ focus: "everyday" | "hsk" }` is 400 `VALIDATION_ERROR`.
 *
 * A guest gets 401 `AUTH_REQUIRED` before the handler runs (a guest keeps the focus in local storage).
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
import type { Focus, FocusEnvelope } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { FocusPreferenceService } from "../services/FocusPreferenceService.js";
import { FOCUS_VALUES, isFocus } from "../types/focus-preference.js";

const logger = createLogger("FocusPreferenceNestController");

function invalid(detail: string): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: `Failed to save focus preference: ${detail}`,
  });
}

/** Returns the validated focus, or throws a 400 naming what is wrong. */
function parseUpdateBody(body: unknown): Focus {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalid("body must be an object");
  }
  const unknownKey = Object.keys(body).find((key) => key !== "focus");
  if (unknownKey !== undefined) {
    throw invalid(`unknown field "${unknownKey}"`);
  }
  const { focus } = body as { focus?: unknown };
  if (!isFocus(focus)) {
    throw invalid(`focus must be one of ${FOCUS_VALUES.join(", ")}`);
  }
  return focus;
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
export class FocusPreferenceNestController {
  constructor(@Inject(FocusPreferenceService) private readonly service: FocusPreferenceService) {}

  /** GET /v1/preferences/focus: the caller's focus. */
  @Get("focus")
  @UseGuards(RequireAuthGuard)
  async get(@Req() req: Request): Promise<FocusEnvelope> {
    const userId = requireUserId(req, "Failed to load focus preference");
    try {
      return { success: true, data: await this.service.get(userId) };
    } catch (err) {
      logger.error("Failed to load focus preference", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load focus preference",
      });
    }
  }

  /** PUT /v1/preferences/focus: saves the caller's focus. */
  @Put("focus")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async put(@Body() body: unknown, @Req() req: Request): Promise<FocusEnvelope> {
    const focus = parseUpdateBody(body);
    const userId = requireUserId(req, "Failed to save focus preference");
    try {
      return { success: true, data: await this.service.set(userId, focus) };
    } catch (err) {
      logger.error("Failed to save focus preference", err);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: "Failed to save focus preference",
      });
    }
  }
}
