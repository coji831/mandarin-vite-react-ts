/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate-attempts-nest.controller.ts
 * @description NestJS controller for the gate scoring orchestrator (Epic 31 /
 * Story 31-4, moved 29-3).
 *
 * Route (ROUTE_PATTERNS.toneGateAttempts):
 *   - `POST /v1/tone-gate/attempts` (`OptionalAuthGuard`, multipart).
 *     Fields: `drillId`, `drillIndex`, `totalDrills`, `durationMs`, `f0`
 *     (JSON array of `{ tMs, hz }`) and the ephemeral `audio` file (in-memory
 *     only, 5 MB cap). Required header: `Idempotency-Key`. Returns the shared
 *     `ToneGateAttemptResponse`.
 *
 * Guest token issuance-on-pass: when a guest passes the last drill, this
 * controller sets the server-signed HttpOnly `toneGateToken` cookie (24 h TTL)
 * on the response. Never set on `in_progress` / `retry` / errors, and never
 * for registered callers (their pass is `PhaseGate.toneGatePassed`).
 *
 * Error contract (serialized by the global `AppExceptionFilter` into the
 * `{ code, message, requestId }` envelope):
 *   - invalid/missing input, missing `Idempotency-Key`, or a drill that does
 *     not fit the drill set (before any scoring call) → 400 `VALIDATION_ERROR`
 *   - scorer over the latency budget → 504 `SPEECH_API_LATENCY_EXCEEDED`
 *   - scorer unavailable (M1 not-configured binding) → 503 `SCORER_UNAVAILABLE`
 *   - anything else → 500 `INTERNAL_ERROR`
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
import { config } from "../../../shared/config/index.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import {
  TONE_GATE_TOKEN_COOKIE,
  TONE_GATE_TOKEN_TTL_SECONDS,
  ToneGateTokenService,
} from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import { ToneGateGuestIdentityService } from "../../../shared/infrastructure/security/ToneGateGuestIdentityService.js";
import { resolveScoringOwner } from "../../speech-scoring/nest/scoring-owner.js";
import {
  IdempotencyKeyConflictError,
  ScorerUnavailableError,
  ScoringLatencyExceededError,
  ToneGateAttemptValidationError,
} from "../../speech-scoring/services/scorer-errors.js";
import {
  MAX_AUDIO_BYTES,
  parseScoringFields,
  type UploadedAudioFile,
} from "../../speech-scoring/nest/scoring-request.js";
import { ToneGateOrchestrator } from "../services/ToneGateOrchestrator.js";

const logger = createLogger("ToneGateAttemptsNestController");

const GATE_ERROR_MESSAGE = "Failed to score the gate attempt";

function validationError(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: GATE_ERROR_MESSAGE,
  });
}

@Controller("v1/tone-gate")
export class ToneGateAttemptsNestController {
  constructor(
    @Inject(ToneGateOrchestrator)
    private readonly orchestrator: ToneGateOrchestrator,
    @Inject(ToneGateTokenService)
    private readonly toneGateTokenService: ToneGateTokenService,
    @Inject(ToneGateGuestIdentityService)
    private readonly guestIdentity: ToneGateGuestIdentityService,
  ) {}

  /** POST /v1/tone-gate/attempts — score one drill of the gate attempt. */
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
    const parsed = parseScoringFields(body, file, req);
    if (parsed === null) throw validationError();

    // `OptionalAuthGuard`: registered → `req.userId` set; guest → undefined.
    // Guests are keyed by the signed `toneGateGuest` cookie (Story 31-5).
    const { ownerKey, isGuest, registeredUserId } = resolveScoringOwner(
      req,
      res,
      this.guestIdentity,
    );

    try {
      const response = await this.orchestrator.submitGateAttempt({
        drillId: parsed.drillId,
        drillIndex: parsed.drillIndex,
        totalDrills: parsed.totalDrills,
        durationMs: parsed.durationMs,
        f0: parsed.f0,
        audio: parsed.audio,
        idempotencyKey: parsed.idempotencyKey,
        ownerKey,
        isGuest,
        userId: registeredUserId,
      });

      if (response.status === "passed" && isGuest) {
        this.setGuestTokenCookie(res);
      }
      return response;
    } catch (error) {
      if (
        error instanceof ToneGateAttemptValidationError ||
        error instanceof IdempotencyKeyConflictError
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
      logger.error("Failed to score the gate attempt", error);
      throw new InternalServerErrorException({
        code: "INTERNAL_ERROR",
        message: GATE_ERROR_MESSAGE,
      });
    }
  }

  private setGuestTokenCookie(res: Response): void {
    const isProduction = config.nodeEnvironment === "production";
    const token = this.toneGateTokenService.signToken();
    res.cookie(TONE_GATE_TOKEN_COOKIE, token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
      maxAge: TONE_GATE_TOKEN_TTL_SECONDS * 1000,
    });
  }
}
