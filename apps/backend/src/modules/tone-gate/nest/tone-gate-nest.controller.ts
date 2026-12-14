/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate-nest.controller.ts
 * @description NestJS controller for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `toneGateDrills` — `GET /v1/tone-gate/drills` (public, no auth). Returns
 *     the 20 inert minimal-pair drills owned by Epic 29.
 *   - `toneGateStatus` — `GET /v1/tone-gate/status` (`OptionalAuthGuard`).
 *     Returns `{ passed: boolean }`: registered callers read
 *     `PhaseGate.toneGatePassed`; guests verify the server-signed HttpOnly
 *     `toneGateToken` cookie. No scores are exposed and a client boolean is
 *     never consulted.
 *
 * Fail-fast at the boundary: the reads take no input; failures return the
 * backend error-message convention `"Failed to {action} {resource}"` with a
 * stable `code`, serialized by the global `AppExceptionFilter` into the
 * `{ code, message, requestId }` envelope.
 */

import {
  Controller,
  Get,
  Inject,
  InternalServerErrorException,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { createLogger } from "../../../shared/utils/logger.js";
import { OptionalAuthGuard } from "../../../nest/guards/optional-auth.guard.js";
import { TONE_GATE_TOKEN_COOKIE } from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import { ToneGateService } from "../services/ToneGateService.js";
import type { ToneGateDrillDto, ToneGateStatusDto } from "../types/index.js";

const logger = createLogger("ToneGateNestController");

@Controller("v1/tone-gate")
export class ToneGateNestController {
  constructor(@Inject(ToneGateService) private readonly toneGateService: ToneGateService) {}

  /** GET /v1/tone-gate/drills — public reference data. */
  @Get("drills")
  async getDrills(): Promise<ToneGateDrillDto[]> {
    try {
      return await this.toneGateService.getDrills();
    } catch (err) {
      logger.error("Failed to load tone gate drills", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load tone gate drills",
      });
    }
  }

  /** GET /v1/tone-gate/status — registered from PhaseGate, guest from cookie token. */
  @Get("status")
  @UseGuards(OptionalAuthGuard)
  async getStatus(@Req() req: Request): Promise<ToneGateStatusDto> {
    try {
      const userId = req.userId;
      if (userId) {
        return await this.toneGateService.getStatusForRegisteredUser(userId);
      }
      const rawCookie = (req.cookies as Record<string, unknown> | undefined)?.[
        TONE_GATE_TOKEN_COOKIE
      ];
      const token = typeof rawCookie === "string" ? rawCookie : undefined;
      return this.toneGateService.getStatusForGuestToken(token);
    } catch (err) {
      logger.error("Failed to load tone gate status", err);
      throw new InternalServerErrorException({
        code: "LOAD_ERROR",
        message: "Failed to load tone gate status",
      });
    }
  }
}
