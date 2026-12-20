/**
 * @file apps/backend/src/modules/bridge/nest/bridge-nest.controller.ts
 * @description NestJS controller for the path-switch bridge (Epic 41 / Story 41-4).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `bridgeConfirm` — `POST /v1/bridge/confirm` (`OptionalAuthGuard`). Requires an
 *     `Idempotency-Key` header. A registered learner gets the confirmed transition (replays return
 *     the stored one with `replayed: true`). A guest gets `{ transition: null }` with no write; it is
 *     not a 401 wall.
 *
 * Error contract (serialized by the global `AppExceptionFilter` into `{ code, message, requestId }`):
 *   - missing or invalid `Idempotency-Key` → 400 `VALIDATION_ERROR`
 *     (`"Failed to validate Idempotency-Key header"`)
 *   - learner not on the Fast Casual track → 409 `BRIDGE_NOT_FAST_CASUAL`
 *     (`"Failed to confirm bridge transition"`)
 *   - unexpected write failure → 500 `UPDATE_FAILED` (`"Failed to confirm bridge transition"`)
 */
import {
  BadRequestException,
  Controller,
  ConflictException,
  Headers,
  HttpCode,
  Inject,
  InternalServerErrorException,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import {
  BridgeConfirmService,
  BridgeNotFastCasualError,
  type BridgeConfirmResult,
} from "../services/BridgeConfirmService.js";

const logger = createLogger("BridgeNestController");

/** Upper bound on the `Idempotency-Key` length; longer keys are rejected at the boundary. */
const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

@Controller("v1/bridge")
export class BridgeNestController {
  constructor(
    @Inject(BridgeConfirmService) private readonly confirmService: BridgeConfirmService,
  ) {}

  /** POST /v1/bridge/confirm — validate the key, then confirm once per key. */
  @Post("confirm")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
  async confirm(
    @Headers("idempotency-key") idempotencyKey: string | undefined,
    @Req() req: Request,
  ): Promise<BridgeConfirmResult> {
    const key = typeof idempotencyKey === "string" ? idempotencyKey.trim() : "";
    if (key.length === 0 || key.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate Idempotency-Key header",
      });
    }

    const userId = req.userId as string | undefined;
    if (userId === undefined) return { transition: null, replayed: false };

    try {
      return await this.confirmService.confirm(userId, key);
    } catch (error) {
      if (error instanceof BridgeNotFastCasualError) {
        throw new ConflictException({
          code: "BRIDGE_NOT_FAST_CASUAL",
          message: "Failed to confirm bridge transition",
        });
      }
      logger.error("Failed to confirm bridge transition", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to confirm bridge transition",
      });
    }
  }
}
