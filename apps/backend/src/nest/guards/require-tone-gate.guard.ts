/**
 * @file apps/backend/src/nest/guards/require-tone-gate.guard.ts
 * @description NestJS `RequireToneGateGuard` — server-side enforcement of the
 * shared Pinyin & tone gate (Epic 29 / Story 29-4; BM-3).
 *
 * Contract (narrow lock — track-specific study queues only):
 *   - Registered learner (`req.userId` set by `OptionalAuthGuard`) →
 *     allowed only when `PhaseGate.toneGatePassed === true` for that user.
 *   - Guest (`req.userId` undefined) → allowed only when the request carries
 *     the server-signed HttpOnly `toneGateToken` cookie (scope `tone_gate`,
 *     matching `env` claim, signature + 24 h TTL verified).
 *   - Otherwise → 403 `{ code: "TONE_GATE_REQUIRED", message: "Failed to
 *     access gated study queue" }` (serialized by `AppExceptionFilter` into
 *     `{ code, message, requestId }`).
 *
 * No client boolean, header, query parameter or unsigned cookie can grant the
 * pass, and the error payload carries no score details. Apply the guard to
 * track-specific study-queue routes only, mounted AFTER `OptionalAuthGuard` so
 * a registered caller's identity is attached:
 *   `@UseGuards(OptionalAuthGuard, RequireToneGateGuard)`
 * Epics 35/38 adopt it on their study-queue routes; browsing, reading,
 * freeform practice and gate retry never mount it.
 */

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { Request } from "express";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import { ToneGatePassRepository } from "../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import {
  TONE_GATE_TOKEN_COOKIE,
  ToneGateTokenService,
} from "../../shared/infrastructure/security/ToneGateTokenService.js";

/** Stable error contract for a denied (unpassed) caller. */
export const TONE_GATE_REQUIRED_ERROR = {
  code: "TONE_GATE_REQUIRED",
  message: ERROR_MESSAGES.TONE_GATE_REQUIRED,
} as const;

@Injectable()
export class RequireToneGateGuard implements CanActivate {
  constructor(
    @Inject(ToneGatePassRepository)
    private readonly toneGatePassRepository: ToneGatePassRepository,
    @Inject(ToneGateTokenService)
    private readonly toneGateTokenService: ToneGateTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const userId = req.userId;

    if (userId) {
      const passed = await this.toneGatePassRepository.isToneGatePassed(userId);
      if (passed) return true;
      throw new ForbiddenException(TONE_GATE_REQUIRED_ERROR);
    }

    const rawCookie = (req.cookies as Record<string, unknown> | undefined)?.[
      TONE_GATE_TOKEN_COOKIE
    ];
    const token = typeof rawCookie === "string" ? rawCookie : undefined;
    if (this.toneGateTokenService.isValidToken(token)) return true;

    throw new ForbiddenException(TONE_GATE_REQUIRED_ERROR);
  }
}
