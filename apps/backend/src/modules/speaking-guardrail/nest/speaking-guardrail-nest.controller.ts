/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/speaking-guardrail-nest.controller.ts
 * @description NestJS controller for the speaking guardrail (Epic 37 / Story 37-2).
 *
 * Routes (all `RequireAuthGuard`, the repo's JWT guard; no tier or route gate):
 *   - `GET  /v1/speaking/status` — weekly minutes, target, flags, tutor links.
 *   - `POST /v1/speaking/log`    — idempotent on `clientLogId`; the ISO week is
 *     computed server-side from `completedAt`.
 *   - `PUT  /v1/speaking/target` — override 120..1200.
 *
 * Errors: invalid input -> 400 `VALIDATION_ERROR`; unexpected failure -> 500
 * (`LOAD_FAILED` / `LOG_FAILED` / `UPDATE_FAILED`). The global
 * `AppExceptionFilter` serializes them into `{ code, message, requestId }`.
 * `/v1/speaking/attempts` (Epic 31) is a sibling and is not touched.
 */
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import type { SpeakingLogResponse, SpeakingStatus } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { ReleaseFlagGuard, RequireReleaseFlag } from "../../release-flags/index.js";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";
import { SpeakingValidationError } from "../types/index.js";
import { parseLogBody, parseTargetBody } from "./speaking-guardrail-validation.js";

const logger = createLogger("SpeakingGuardrailNestController");

@Controller("v1/speaking")
@UseGuards(RequireAuthGuard, ReleaseFlagGuard)
@RequireReleaseFlag("guardrail_nudges_enabled")
export class SpeakingGuardrailNestController {
  constructor(
    @Inject(SpeakingGuardrailService) private readonly service: SpeakingGuardrailService,
  ) {}

  @Get("status")
  async getStatus(@Req() req: Request): Promise<SpeakingStatus> {
    try {
      return await this.service.getStatus(req.userId as string);
    } catch (error) {
      logger.error("Failed to load speaking status", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load speaking status",
      });
    }
  }

  @Post("log")
  @HttpCode(200)
  @UseGuards(DenyAdminStudyWriteGuard)
  async log(@Body() body: unknown, @Req() req: Request): Promise<SpeakingLogResponse> {
    try {
      const input = parseLogBody(body);
      return await this.service.log(req.userId as string, input);
    } catch (error) {
      if (error instanceof SpeakingValidationError) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to log speaking session",
        });
      }
      logger.error("Failed to log speaking session", error);
      throw new InternalServerErrorException({
        code: "LOG_FAILED",
        message: "Failed to log speaking session",
      });
    }
  }

  @Put("target")
  @UseGuards(DenyAdminStudyWriteGuard)
  async setTarget(@Body() body: unknown, @Req() req: Request): Promise<{ targetMinutes: number }> {
    try {
      const request = parseTargetBody(body);
      const targetMinutes = await this.service.setTarget(req.userId as string, request);
      return { targetMinutes };
    } catch (error) {
      if (error instanceof SpeakingValidationError) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to update speaking target",
        });
      }
      logger.error("Failed to update speaking target", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to update speaking target",
      });
    }
  }
}
