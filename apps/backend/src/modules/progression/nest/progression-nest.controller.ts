/**
 * @file apps/backend/src/modules/progression/nest/progression-nest.controller.ts
 * @description NestJS controller for the progression module (Story 24-13 — Quiz
 * + Progression Port). Same query/body/path parsing + string coercion, same
 * service delegation, same 2xx JSON, same 4xx/5xx `code`/`message` (the global
 * 24-3 `AppExceptionFilter` serializes thrown `HttpException`s into the
 * `{ code, message, requestId }` envelope; `code`/`message` are byte-for-byte
 * equal to the previous surface's legacy `{ error, code }` body).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `GET  /v1/progression/foundation-progress`        → optionalAuth
 *   - `PUT  /v1/progression/foundation-progress/:sectionId` → requireAuth
 *   - `GET  /v1/progression/phase-gate`                 → optionalAuth
 *   - `GET  /v1/progression/gates`                      → optionalAuth (CALIBRATED guest)
 *   - `PUT  /v1/progression/phase-gate`                 → requireAuth
 *   - `GET  /v1/progression/radical-progress`           → optionalAuth
 *   - `GET  /v1/progression/pivot-status`             → optionalAuth (Epic 40 / Story 40-5: a guest gets the empty status; Epic 48 / 48-4: flag OFF answers the empty status with 200, not 404)
 *   - `POST /v1/progression/pivot-preview/acknowledge` → requireAuth (Epic 40 / Story 40-6: 204, idempotent)
 *   - `PUT  /v1/progression/radical-progress/:radicalId` → requireAuth
 *
 * Guard mapping:
 * the read routes →
 * the CALIBRATED `OptionalAuthGuard` (24-5) — a guest proceeds with `req.userId`
 * UNDEFINED and the controller returns session-local/empty shapes (F6: never
 * another user's rows, never all-unlocked). The write routes (`foundation-
 * progress/:sectionId`, `phase-gate`, `radical-progress/:radicalId`) →
 * `RequireAuthGuard` (registered-only persistence).
 *
 * ONE GUEST ANSWER, TWO SHAPES (25-2 — the 24-13/24-7 follow-up): a guest is
 * Phase-1-only (`createGuestPhaseGate()` → `currentPhase: 1, isGuest: true`),
 * so the Phase 2 IME / character-count / Phase 3→4 gates are NOT passed. Both
 * guest branches derive from that ONE answer — `getPhaseGate` returns it
 * verbatim, `getGates` projects it through `buildGuestGateStatus(...)` — so
 * there is no second hand-written "Guest — Phase 1 only" payload to drift.
 * Retains the 24-7 calibration (never all-unlocked) and the 24-13 F6 contract
 * deviation from the retired Express all-passed `GUEST` object; the parity
 * harness asserts both shapes for the same anonymous identity.
 *
 * There is NO server-side gate cache (neither branch touches Redis/Prisma for
 * a guest; an authed read recomputes from the database every time), so no
 * identity can be served another identity's gate. The 25-2 integration
 * harness pins that as an invariant, not an observation.
 *
 * The `if (!userId)` 401 `AUTH_ERROR`/empty branches on the user-scoped routes
 * are defense-in-depth (unreachable under `RequireAuthGuard`).
 */

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  InternalServerErrorException,
  Param,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { createLogger } from "../../../shared/utils/logger.js";
import { createGuestPhaseGate } from "@mandarin/shared-constants";
import { ProgressionService } from "../services/ProgressionService.js";
import { buildGuestGateStatus } from "../services/gateStatus.factory.js";
import { ReviewService } from "../../review/services/ReviewService.js";
import type { PivotStatusResponse } from "@mandarin/shared-types";
import { PivotStatusService } from "../../pivot/index.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import {
  ReleaseFlagEvaluator,
  ReleaseFlagGuard,
  RequireReleaseFlag,
} from "../../release-flags/index.js";
import { DenyAdminStudyWriteGuard } from "../../../nest/guards/deny-admin-study-write.guard.js";
import { RequireAuthGuard } from "../../../nest/guards/require-auth.guard.js";

const logger = createLogger("ProgressionNestController");

/**
 * NestJS controller for the progression module (Story 24-13).
 */
@Controller("v1/progression")
export class ProgressionNestController {
  constructor(
    @Inject(ProgressionService) private readonly progressionService: ProgressionService,
    @Inject(ReviewService) private readonly reviewService: ReviewService,
    @Inject(PivotStatusService) private readonly pivotStatusService: PivotStatusService,
    @Inject(ReleaseFlagEvaluator) private readonly releaseFlags: ReleaseFlagEvaluator,
  ) {}

  /**
   * GET /v1/progression/foundation-progress
   * Fetch user's foundation section progress (auto-initializes 4 records if
   * none exist). optionalAuth — a guest gets `[]` (no tracking data).
   */
  @Get("foundation-progress")
  @UseGuards(OptionalAuthGuard)
  async getFoundationProgress(@Req() req: Request): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest user — no tracking data
        return [];
      }
      const progress = await this.progressionService.getOrCreateFoundationProgress(userId);
      return progress;
    } catch (error) {
      logger.error("Error fetching foundation progress", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to fetch foundation progress",
      });
    }
  }

  /**
   * PUT /v1/progression/foundation-progress/:sectionId
   * Mark a foundation section as completed. requireAuth — progress persistence
   * requires a registered user.
   */
  @Put("foundation-progress/:sectionId")
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async markSectionCompleted(
    @Param("sectionId") sectionIdParam: string,
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest user — no-op
        return { sectionId: sectionIdParam, completed: false };
      }
      const sectionId = String(sectionIdParam);
      const progress = await this.progressionService.upsertFoundationProgress(
        userId,
        sectionId,
        true,
      );
      return progress;
    } catch (error) {
      if (error instanceof Error && error.message?.startsWith("Invalid sectionId")) {
        throw new BadRequestException({ code: "VALIDATION_ERROR", message: error.message });
      }
      logger.error("Error marking section completed", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to mark section completed",
      });
    }
  }

  /**
   * GET /v1/progression/phase-gate
   * Fetch user's phase gate status (auto-creates with defaults if none
   * exists). optionalAuth — a guest gets the calibrated
   * `createGuestPhaseGate()` (`currentPhase: 1, isGuest: true` — 24-7); this is
   * the ONE guest answer `getGates` derives its payload from (25-2).
   */
  @Get("phase-gate")
  @UseGuards(OptionalAuthGuard)
  async getPhaseGate(@Req() req: Request): Promise<unknown> {
    const userId = req.userId;
    if (!userId) {
      // Guest — calibrated Phase-1 gate (never all-unlocked). Source of truth
      // for every guest surface: /gates derives from this same value.
      return createGuestPhaseGate();
    }
    try {
      const phaseGate = await this.progressionService.getOrCreatePhaseGate(userId);
      return phaseGate;
    } catch (error) {
      logger.error("Error fetching phase gate", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to fetch phase gate",
      });
    }
  }

  /**
   * GET /v1/progression/gates
   * Fetch COMPUTED gate statuses (Phase 2 IME, character count ≥500, Phase
   * 3→4 comprehension). optionalAuth — the guest branch projects the SAME
   * `createGuestPhaseGate()` answer `getPhaseGate` serves through
   * `buildGuestGateStatus()`, so the Phase 2+ gates stay locked exactly as
   * `/phase-gate` reports for that anonymous identity (never all-unlocked).
   */
  @Get("gates")
  @UseGuards(OptionalAuthGuard)
  async getGates(@Req() req: Request): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest — one derived payload from the shared guest answer (25-2); no
        // hand-written gate literal survives here to drift from /phase-gate.
        return buildGuestGateStatus(createGuestPhaseGate());
      }
      const gates = await this.progressionService.getGateStatus(userId);
      return gates;
    } catch (error) {
      logger.error("Error fetching gate status", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load gate status",
      });
    }
  }

  /**
   * PUT /v1/progression/phase-gate
   * Update phase gate progression after a quiz attempt. requireAuth — phase
   * gating requires a registered user (guests never reach this handler).
   */
  @Put("phase-gate")
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async updatePhaseGate(
    @Body() body: { phase?: number; passed?: boolean; gateCriteria?: string },
    @Req() req: Request,
  ): Promise<unknown> {
    try {
      const { phase, passed, gateCriteria } = body ?? {};
      // RequireAuthGuard guarantees req.userId — typed string (unreachable
      // undefined; mirror the Express `req.userId!`). The `as` mirrors the
      // Express any-typed `req.body` pass-through — the service treats
      // undefined phase/passed as falsy (same as Express).
      const userId = req.userId as string;
      const updated = await this.progressionService.updatePhaseGate(userId, {
        phase,
        passed,
        gateCriteria,
      } as { phase: number; passed: boolean; gateCriteria?: string });
      return updated;
    } catch (error) {
      logger.error("Error updating phase gate", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to update phase gate",
      });
    }
  }

  /**
   * GET /v1/progression/radical-progress
   * Fetch user's radical progress records. optionalAuth — a guest gets `[]`
   * (no tracking data).
   */
  @Get("radical-progress")
  @UseGuards(OptionalAuthGuard)
  async getRadicalProgress(@Req() req: Request): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest user — no tracking data
        return [];
      }
      const progress = await this.progressionService.getRadicalProgress(userId);
      return progress;
    } catch (error) {
      logger.error("Error fetching radical progress", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load radical progress",
      });
    }
  }

  /**
   * GET /v1/progression/pivot-status
   * The Fast Casual pivot status (Epic 40 / Story 40-5): `pivoted`, the track, the mastered
   * spoken count, the threshold and the readiness diagnostic. optionalAuth: a guest gets the
   * empty status (not pivoted, no track). The read never writes.
   *
   * Epic 48 / Story 48-4 (M4 contract change): `month4_pivot_enabled` OFF is an expected state,
   * not an error. The route answers 200 with the same empty pre-pivot body a guest gets, never
   * the learner's own status. The flag still gates pivot writes (the acknowledgment route).
   */
  @Get("pivot-status")
  @UseGuards(OptionalAuthGuard)
  async getPivotStatus(@Req() req: Request): Promise<PivotStatusResponse> {
    try {
      const userId = req.userId;
      const enabled = await this.releaseFlags.isEnabled("month4_pivot_enabled", {
        userId: userId ?? null,
      });
      return await this.pivotStatusService.getStatus(enabled ? userId : undefined);
    } catch (error) {
      logger.error("Error fetching pivot status", error);
      throw new InternalServerErrorException({
        code: "LOAD_FAILED",
        message: "Failed to load pivot status",
      });
    }
  }

  /**
   * POST /v1/progression/pivot-preview/acknowledge
   * Record the learner's acknowledgment of the clean-hanzi preview (Epic 40 / Story 40-6).
   * Sets the acknowledgment once; a repeat call is a no-op. requireAuth: a guest gets 401
   * from the guard and never reaches this handler. Gated by `month4_pivot_enabled` (Epic 48 /
   * Story 48-4, 2026-12-23): with the flag off the route answers 404 and writes no row.
   */
  @Post("pivot-preview/acknowledge")
  @HttpCode(204)
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard, ReleaseFlagGuard)
  @RequireReleaseFlag("month4_pivot_enabled")
  async acknowledgePivotPreview(@Req() req: Request): Promise<void> {
    try {
      const userId = req.userId as string;
      await this.progressionService.acknowledgePivotPreview(userId);
    } catch (error) {
      logger.error("Error acknowledging pivot preview", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to acknowledge pivot preview",
      });
    }
  }

  /**
   * PUT /v1/progression/radical-progress/:radicalId
   * Create or update radical progress. If memorized=true, triggers the
   * ReviewItem side-effect via ReviewService (fire-and-forget, controller-level
   * orchestration — verbatim the Express controller). requireAuth — progress
   * persistence requires a registered user.
   */
  @Put("radical-progress/:radicalId")
  @UseGuards(RequireAuthGuard, DenyAdminStudyWriteGuard)
  async upsertRadicalProgress(
    @Param("radicalId") radicalIdParam: string,
    @Body() body: { memorized?: boolean; recognitionLevel?: number },
    @Req() req: Request,
  ): Promise<unknown> {
    const userId = req.userId;
    try {
      if (!userId) {
        // Guest user — no-op
        return {
          radicalId: radicalIdParam,
          memorized: body.memorized ?? false,
          recognitionLevel: body.recognitionLevel ?? 0,
        };
      }
      const radicalId = String(radicalIdParam);
      const { memorized, recognitionLevel } = body ?? {};

      const progress = await this.progressionService.upsertRadicalProgress(userId, radicalId, {
        memorized: memorized ?? false,
        recognitionLevel: recognitionLevel ?? 0,
      });

      // Side-effect: if memorized, create a ReviewItem via ReviewService
      // (fire-and-forget)
      if (memorized && this.reviewService) {
        this.reviewService
          .recordRating(userId, {
            itemType: "radical",
            itemId: radicalId,
            rating: "good",
          })
          .catch((err: Error) => {
            logger.warn("Failed to create ReviewItem for radical", err);
          });
      }

      return progress;
    } catch (error) {
      if (error instanceof Error && error.message?.startsWith("Invalid radicalId")) {
        throw new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Failed to update radical progress",
        });
      }
      logger.error("Error upserting radical progress", error);
      throw new InternalServerErrorException({
        code: "UPDATE_FAILED",
        message: "Failed to update radical progress",
      });
    }
  }
}
