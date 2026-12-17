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
 *   - invalid/missing input or missing `Idempotency-Key` (before any scoring
 *     call) → 400 `VALIDATION_ERROR`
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
  ServiceUnavailableException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import multer from "multer";
import type { Request } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import type { ToneF0Sample, ToneGateAttemptResponse } from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { SpeakingAttemptsService } from "../services/SpeakingAttemptsService.js";
import {
  IdempotencyKeyConflictError,
  ScorerUnavailableError,
  ScoringLatencyExceededError,
} from "../services/scorer-errors.js";

const logger = createLogger("SpeakingAttemptsNestController");

const SCORE_ERROR_MESSAGE = "Failed to score the take";
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

/** Multer in-memory file shape (no `@types/multer` dependency). */
interface UploadedAudioFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

function validationError(): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: SCORE_ERROR_MESSAGE,
  });
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseNonNegativeInteger(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function parsePositiveInteger(raw: unknown): number | null {
  const value = parseNonNegativeInteger(raw);
  return value !== null && value >= 1 ? value : null;
}

function parseNonNegativeNumber(raw: unknown): number | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function parseF0Samples(raw: unknown): ToneF0Sample[] | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const samples: ToneF0Sample[] = [];
  for (const item of parsed) {
    if (!isPlainRecord(item)) return null;
    const { tMs, hz } = item;
    if (typeof tMs !== "number" || !Number.isFinite(tMs)) return null;
    if (hz !== null && (typeof hz !== "number" || !Number.isFinite(hz))) return null;
    samples.push({ tMs, hz });
  }
  return samples;
}

@Controller("v1/speaking")
export class SpeakingAttemptsNestController {
  constructor(
    @Inject(SpeakingAttemptsService)
    private readonly speakingAttemptsService: SpeakingAttemptsService,
  ) {}

  /** POST /v1/speaking/attempts — validate and score one speaking take. */
  @Post("attempts")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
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
  ): Promise<ToneGateAttemptResponse> {
    const fields = isPlainRecord(body) ? body : {};
    const format = fields.format;
    if (format !== "shadowing" && format !== "read-aloud") throw validationError();

    const drillId = typeof fields.drillId === "string" ? fields.drillId.trim() : "";
    if (drillId.length === 0) throw validationError();

    const drillIndex = parseNonNegativeInteger(fields.drillIndex);
    if (drillIndex === null) throw validationError();

    const totalDrills = parsePositiveInteger(fields.totalDrills);
    if (totalDrills === null) throw validationError();

    const durationMs = parseNonNegativeNumber(fields.durationMs);
    if (durationMs === null) throw validationError();

    const f0 = parseF0Samples(fields.f0);
    if (f0 === null) throw validationError();

    if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
      throw validationError();
    }

    const rawIdempotencyKey = req.headers["idempotency-key"];
    const idempotencyKey = typeof rawIdempotencyKey === "string" ? rawIdempotencyKey.trim() : "";
    if (idempotencyKey.length === 0) throw validationError();

    // `OptionalAuthGuard`: registered → `req.userId` set; guest → undefined.
    // The signed guest-identity cookie lands in Story 31-5, so a guest key is
    // a placeholder owner for now.
    const userId = req.userId;
    const isGuest = typeof userId !== "string" || userId.length === 0;
    const ownerKey = isGuest ? "guest" : `user:${userId}`;

    try {
      return await this.speakingAttemptsService.submitSpeakingAttempt({
        format,
        drillId,
        drillIndex,
        totalDrills,
        durationMs,
        f0,
        audio: {
          buffer: file.buffer,
          mimeType: file.mimetype || "application/octet-stream",
          filename: file.originalname || "take.webm",
        },
        idempotencyKey,
        ownerKey,
        isGuest,
      });
    } catch (error) {
      if (error instanceof IdempotencyKeyConflictError) {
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
