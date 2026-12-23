/**
 * @file apps/backend/src/modules/bridge/nest/bridge-nest.controller.ts
 * @description NestJS controller for the path-switch bridge (Epic 41 / Story 41-4).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `bridgeConfirm` — `POST /v1/bridge/confirm` (`OptionalAuthGuard`). Requires an
 *     `Idempotency-Key` header. A registered learner gets the confirmed transition (replays return
 *     the stored one with `replayed: true`). A guest gets `{ transition: null }` with no write; it is
 *     not a 401 wall.
 *   - `bridgeCarryover` — `GET /v1/bridge/carryover` (`OptionalAuthGuard`). Read-only: returns the
 *     carryover summary (`{ carryover: { carriedAudioCount, carriedRecognitionCount, residualByTier } }`)
 *     for a registered learner, and `{ carryover: null }` with no read for a guest; it is not a 401 wall.
 *   - `bridgeQueue` — `GET /v1/bridge/queue` (`OptionalAuthGuard`). Read-only: returns the caller's
 *     `BridgeQueueItem` rows for their most recent transition
 *     (`{ queue: { items, dailyBridgeCap } }`, `items: []` for an empty learner) and
 *     `{ queue: null }` with no read for a guest; it is not a 401 wall.
 *   - `bridgeItemComplete` — `POST /v1/bridge/items/:bridge_item_id/complete` (`OptionalAuthGuard`).
 *     A registered learner completes its own queue item (`unlock_status` becomes `completed`). A
 *     Tier 2 item still `locked_pending_recognition` is refused with 409 `BRIDGE_TIER_LOCKED`. A
 *     guest gets `{ item: null }` with no write; it is not a 401 wall.
 *
 * Error contract (serialized by the global `AppExceptionFilter` into `{ code, message, requestId }`):
 *   - missing or invalid `Idempotency-Key` → 400 `VALIDATION_ERROR`
 *     (`"Failed to validate Idempotency-Key header"`)
 *   - invalid `bridge_item_id` path parameter → 400 `VALIDATION_ERROR`
 *     (`"Failed to validate bridge item id"`)
 *   - learner not on the Fast Casual track → 409 `BRIDGE_NOT_FAST_CASUAL`
 *     (`"Failed to confirm bridge transition"`)
 *   - Tier 2 item whose recognition is not passing → 409 `BRIDGE_TIER_LOCKED`
 *     (`"Failed to complete bridge item"`)
 *   - bridge item not found for the learner → 404 `NOT_FOUND` (`"Failed to complete bridge item"`)
 *   - unexpected write failure → 500 `UPDATE_FAILED` (`"Failed to {confirm bridge transition|complete bridge item}"`)
 *   - unexpected carryover read failure → 500 `LOAD_FAILED` (`"Failed to load bridge carryover"`)
 *   - unexpected queue read failure → 500 `LOAD_FAILED` (`"Failed to load bridge queue"`)
 */
import {
  BadRequestException,
  Controller,
  ConflictException,
  Get,
  Headers,
  HttpCode,
  Inject,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { ReleaseFlagGuard, RequireReleaseFlag } from "../../release-flags/index.js";
import { BridgeCarryoverService } from "../services/BridgeCarryoverService.js";
import type { CarryoverSummary } from "../services/carryoverCalculator.js";
import { BridgeQueueService, type BridgeQueueView } from "../services/BridgeQueueService.js";
import {
  BridgeConfirmService,
  BridgeNotFastCasualError,
  type BridgeConfirmResult,
} from "../services/BridgeConfirmService.js";
import {
  BridgeItemCompleteService,
  BridgeItemNotFoundError,
  BridgeTierLockedError,
  type BridgeItemCompleteResult,
} from "../services/BridgeItemCompleteService.js";

const logger = createLogger("BridgeNestController");

/** Upper bound on the `Idempotency-Key` length; longer keys are rejected at the boundary. */
const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

/** Canonical UUID shape (the `BridgeQueueItem.bridge_item_id` default). Anything else is rejected. */
const BRIDGE_ITEM_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Epic 48 / Story 48-4: every bridge route is gated by `bridge_enabled`. The class-level chain runs
 * `OptionalAuthGuard` first, so `req.user` is set before `ReleaseFlagGuard` evaluates the flag. The
 * flag is `follow` for guests (see `RELEASE_FLAG_GUEST_POLICY`): a guest gets the row value. The
 * per-route `OptionalAuthGuard` below is kept so the handler inventory in
 * `optional-auth-coverage.test.ts` stays exact; running it twice is idempotent.
 */
@Controller("v1/bridge")
@UseGuards(OptionalAuthGuard, ReleaseFlagGuard)
@RequireReleaseFlag("bridge_enabled")
export class BridgeNestController {
  constructor(
    @Inject(BridgeConfirmService) private readonly confirmService: BridgeConfirmService,
    @Inject(BridgeItemCompleteService)
    private readonly itemCompleteService: BridgeItemCompleteService,
    @Inject(BridgeCarryoverService) private readonly carryoverService: BridgeCarryoverService,
    @Inject(BridgeQueueService) private readonly queueService: BridgeQueueService,
  ) {}

  /** POST /v1/bridge/confirm — validate the key, then confirm once per key. */
  @Post("confirm")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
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
          message: ERROR_MESSAGES.BRIDGE_NOT_FAST_CASUAL,
        });
      }
      logger.error("Failed to confirm bridge transition", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to confirm bridge transition",
      });
    }
  }

  /** GET /v1/bridge/carryover — read-only carryover summary; a guest gets `null` with no read. */
  @Get("carryover")
  @UseGuards(OptionalAuthGuard)
  async carryover(@Req() req: Request): Promise<{ carryover: CarryoverSummary | null }> {
    const userId = req.userId as string | undefined;
    if (userId === undefined) return { carryover: null };

    try {
      return { carryover: await this.carryoverService.read(userId) };
    } catch (error) {
      logger.error("Failed to load bridge carryover", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load bridge carryover",
      });
    }
  }

  /** GET /v1/bridge/queue — read-only queue items; a guest gets `null` with no read. */
  @Get("queue")
  @UseGuards(OptionalAuthGuard)
  async queue(@Req() req: Request): Promise<{ queue: BridgeQueueView | null }> {
    const userId = req.userId as string | undefined;
    if (userId === undefined) return { queue: null };

    try {
      return { queue: await this.queueService.read(userId) };
    } catch (error) {
      logger.error("Failed to load bridge queue", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load bridge queue",
      });
    }
  }

  /** POST /v1/bridge/items/:bridge_item_id/complete — validate the id, then complete an unlocked item. */
  @Post("items/:bridge_item_id/complete")
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard, DenyAdminStudyWriteGuard)
  async complete(
    @Param("bridge_item_id") bridgeItemId: string,
    @Req() req: Request,
  ): Promise<BridgeItemCompleteResult> {
    if (typeof bridgeItemId !== "string" || !BRIDGE_ITEM_ID_PATTERN.test(bridgeItemId)) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Failed to validate bridge item id",
      });
    }

    const userId = req.userId as string | undefined;
    if (userId === undefined) return { item: null };

    try {
      const item = await this.itemCompleteService.complete(userId, bridgeItemId);
      return { item };
    } catch (error) {
      if (error instanceof BridgeTierLockedError) {
        throw new ConflictException({
          code: "BRIDGE_TIER_LOCKED",
          message: ERROR_MESSAGES.BRIDGE_TIER_LOCKED,
        });
      }
      if (error instanceof BridgeItemNotFoundError) {
        throw new NotFoundException({
          code: "NOT_FOUND",
          message: "Failed to complete bridge item",
        });
      }
      logger.error("Failed to complete bridge item", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to complete bridge item",
      });
    }
  }
}
