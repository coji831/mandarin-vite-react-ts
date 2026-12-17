/**
 * @file apps/backend/src/modules/speech-scoring/nest/scoring-owner.ts
 * @description Resolves the scoring owner key for the two scoring POST routes
 * (Epic 31 / Story 31-5).
 *
 * Registered callers (`req.userId` set by `OptionalAuthGuard`) own
 * `"user:" + userId` and never receive the guest cookie. Guests are keyed by
 * the signed `toneGateGuest` cookie (30-day TTL); a guest without a valid
 * cookie is minted a fresh id and the cookie is set on the response. The
 * owner key drives the guest attempt budget.
 */
import type { Request, Response } from "express";
import { config } from "../../../shared/config/index.js";
import {
  TONE_GATE_GUEST_COOKIE,
  TONE_GATE_GUEST_TTL_SECONDS,
  ToneGateGuestIdentityService,
} from "../../../shared/infrastructure/security/ToneGateGuestIdentityService.js";

export interface ScoringOwner {
  ownerKey: string;
  isGuest: boolean;
  registeredUserId: string | null;
}

export function resolveScoringOwner(
  req: Request,
  res: Response,
  identity: ToneGateGuestIdentityService,
): ScoringOwner {
  const registeredUserId =
    typeof req.userId === "string" && req.userId.length > 0 ? req.userId : null;
  if (registeredUserId !== null) {
    return { ownerKey: `user:${registeredUserId}`, isGuest: false, registeredUserId };
  }

  const rawCookie: unknown = req.cookies?.[TONE_GATE_GUEST_COOKIE];
  const token = typeof rawCookie === "string" ? rawCookie : undefined;
  let guestId = identity.resolveGuestId(token);
  if (guestId === null) {
    guestId = identity.createGuestId();
    const isProduction = config.nodeEnvironment === "production";
    res.cookie(TONE_GATE_GUEST_COOKIE, identity.signToken(guestId), {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
      maxAge: TONE_GATE_GUEST_TTL_SECONDS * 1000,
    });
  }

  return { ownerKey: `guest:${guestId}`, isGuest: true, registeredUserId: null };
}
