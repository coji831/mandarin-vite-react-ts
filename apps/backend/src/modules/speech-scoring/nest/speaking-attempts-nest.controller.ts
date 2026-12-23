/**
 * @file apps/backend/src/modules/speech-scoring/nest/speaking-attempts-nest.controller.ts
 * @description NestJS controller for the speaking scoring seam (Epic 31 /
 * Story 31-2).
 *
 * Route (ROUTE_PATTERNS.speakingAttempts):
 *   - `POST /v1/speaking/attempts` (`OptionalAuthGuard`).
 *     Multipart fields: `format` (`shadowing` | `read-aloud`), `drillId`,
 *     `drillIndex`, `totalDrills`, `durationMs`, `f0` (JSON array of
 *     `{ tMs, hz }`) and the ephemeral `audio` file (in-memory only, 5 MB cap).
 *     Required header: `Idempotency-Key` (Story 31-3 — replay returns the stored
 *     result with no second scoring call). Returns the shared
 *     `ToneGateAttemptResponse`.
 *
 * Error contract (serialized by the global `AppExceptionFilter` into the
 * `{ code, message, requestId }` envelope):
 *   - invalid/missing input, missing `Idempotency-Key`, or an unknown prompt
 *     `drillId` (before any scoring call) → 400 `VALIDATION_ERROR`
 *   - `Idempotency-Key` bound to another owner → 400 `VALIDATION_ERROR`
 *   - scorer over the latency budget → 504 `SPEECH_API_LATENCY_EXCEEDED`
 *   - scorer unavailable (M1 not-configured binding) → 503 `SCORER_UNAVAILABLE`
 *   - anything else → 500 `INTERNAL_ERROR`
 * The known scoring errors are never swallowed into a verdict.
 */
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpException,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import multer from "multer";
import type { Request, Response } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import type { ToneGateAttemptResponse } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { ToneGateGuestIdentityService } from "../../../shared/infrastructure/security/ToneGateGuestIdentityService.js";
import { resolveScoringOwner } from "./scoring-owner.js";
import { SpeakingAttemptsService } from "../services/SpeakingAttemptsService.js";
import {
  IdempotencyKeyConflictError,
  ScorerUnavailableError,
  ScoringLatencyExceededError,
  ToneGateAttemptValidationError,
} from "../services/scorer-errors.js";
import {
  isPlainRecord,
  MAX_AUDIO_BYTES,
  parseScoringFields,
  type UploadedAudioFile,
} from "./scoring-request.js";

const logger = createLogger("SpeakingAttemptsNestController");

const SCORE_ERROR_MESSAGE = "Failed to score the take";

function validationError(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: SCORE_ERROR_MESSAGE,
  });
}

@Controller("v1/speaking")
export class SpeakingAttemptsNestController {
  constructor(
    @Inject(SpeakingAttemptsService)
    private readonly speakingAttemptsService: SpeakingAttemptsService,
    @Inject(ToneGateGuestIdentityService)
    private readonly guestIdentity: ToneGateGuestIdentityService,
  ) {}

  /** POST /v1/speaking/attempts — validate and score one speaking take. */
  @Post("attempts")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  @UseInterceptors(
    FileInterceptor("audio", {
      storage: multer.memoryStorage(),
      limits: { fileSize: MAX_AUDIO_BYTES },
    }),
  )
  async submitAttempt(
    @Body() body: unknown,
    @UploadedFile() file: UploadedAudioFile | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ToneGateAttemptResponse> {
    const fields = isPlainRecord(body) ? body : {};
    const format = fields.format;
    if (format !== "shadowing" && format !== "read-aloud") throw validationError();

    const parsed = parseScoringFields(body, file, req);
    if (parsed === null) throw validationError();

    // `OptionalAuthGuard`: registered → `req.userId` set; guest → undefined.
    // Guests are keyed by the signed `toneGateGuest` cookie (Story 31-5).
    const { ownerKey, isGuest } = resolveScoringOwner(req, res, this.guestIdentity);

    try {
      return await this.speakingAttemptsService.submitSpeakingAttempt({
        format,
        drillId: parsed.drillId,
        drillIndex: parsed.drillIndex,
        totalDrills: parsed.totalDrills,
        durationMs: parsed.durationMs,
        f0: parsed.f0,
        audio: parsed.audio,
        idempotencyKey: parsed.idempotencyKey,
        ownerKey,
        isGuest,
      });
    } catch (error) {
      if (
        error instanceof IdempotencyKeyConflictError ||
        error instanceof ToneGateAttemptValidationError
      ) {
        throw validationError();
      }
      if (error instanceof ScoringLatencyExceededError) {
        throw new HttpException(
          {
            code: "SPEECH_API_LATENCY_EXCEEDED",
            message: ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
          },
          504,
        );
      }
      if (error instanceof ScorerUnavailableError) {
        throw new ServiceUnavailableException({
          code: "SCORER_UNAVAILABLE",
          message: ERROR_MESSAGES.SCORER_UNAVAILABLE,
        });
      }
      logger.error("Failed to score the take", error);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: SCORE_ERROR_MESSAGE,
      });
    }
  }
}
