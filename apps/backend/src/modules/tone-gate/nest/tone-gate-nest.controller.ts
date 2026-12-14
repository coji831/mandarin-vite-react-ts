/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate-nest.controller.ts
 * @description NestJS controller for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Routes (ROUTE_PATTERNS):
 *   - `toneGateDrills` — `GET /v1/tone-gate/drills` (public, no auth). Returns
 *     the 20 inert minimal-pair drills owned by Epic 29.
 *
 * Fail-fast at the boundary: the read takes no input; failures return the
 * backend error-message convention `"Failed to {action} {resource}"` with a
 * stable `code`, serialized by the global `AppExceptionFilter` into the
 * `{ code, message, requestId }` envelope.
 */

import { Controller, Get, Inject, InternalServerErrorException } from "@nestjs/common";
import { createLogger } from "../../../shared/utils/logger.js";
import { ToneGateService } from "../services/ToneGateService.js";
import type { ToneGateDrillDto } from "../types/index.js";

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
}
