/**
 * @file apps/backend/src/shared/infrastructure/security/ToneGateGuestIdentityService.ts
 * @description Server-signed guest identity cookie (Epic 31 / Story 31-5).
 *
 * Guests have no persisted learner row (`req.userId` is undefined), yet the
 * guest attempt budget must be keyed per guest across requests and across the
 * daily UTC reset. The server issues an HttpOnly `toneGateGuest` cookie whose
 * claims are `{ scope: "tone_gate_guest", env, guestId }` with a 30-day TTL.
 * It is signed with the same access-token secret through
 * `JwtService.JWT_ACCESS_SECRET` and bound to the deployment env
 * (`APP_ENV ?? "production"`) exactly like `ToneGateTokenService`.
 */

import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { JwtService } from "./JwtService.js";

// jsonwebtoken@9 is CommonJS — destructure from default (same reason as JwtService).
const { JsonWebTokenError } = jwt;

/** HttpOnly cookie carrying the signed guest identity. */
export const TONE_GATE_GUEST_COOKIE = "toneGateGuest";

/** Guest identity lifetime — 30 days (must outlive the daily UTC reset). */
export const TONE_GATE_GUEST_TTL_SECONDS = 30 * 24 * 60 * 60;

/** Scope claim value that distinguishes a guest identity from other tokens. */
export const TONE_GATE_GUEST_SCOPE = "tone_gate_guest";

export interface ToneGateGuestTokenPayload {
  scope: typeof TONE_GATE_GUEST_SCOPE;
  env: string;
  guestId: string;
  iat?: number;
  exp?: number;
}

export class ToneGateGuestIdentityService {
  constructor(private readonly jwtService: JwtService) {}

  /** Deployment env a token is bound to — same rule as `JwtService`. */
  private expectedEnv(): string {
    return process.env.APP_ENV ?? "production";
  }

  /** Sign a guest identity token (scope + env + guestId, 30-day TTL). */
  signToken(guestId: string): string {
    return jwt.sign(
      { scope: TONE_GATE_GUEST_SCOPE, env: this.expectedEnv(), guestId },
      this.jwtService.JWT_ACCESS_SECRET,
      { expiresIn: TONE_GATE_GUEST_TTL_SECONDS },
    );
  }

  /**
   * Verify signature, TTL, scope, env and guestId claim.
   * Throws `TokenExpiredError` for expired tokens and `JsonWebTokenError` for
   * tampered/malformed/wrong-scope/wrong-env tokens.
   */
  verifyToken(token: string): ToneGateGuestTokenPayload {
    const payload = jwt.verify(
      token,
      this.jwtService.JWT_ACCESS_SECRET,
    ) as Partial<ToneGateGuestTokenPayload>;
    if (payload.scope !== TONE_GATE_GUEST_SCOPE) {
      throw new JsonWebTokenError("Tone gate guest token scope mismatch");
    }
    if (payload.env !== this.expectedEnv()) {
      throw new JsonWebTokenError(
        `Tone gate guest token env claim does not match APP_ENV (got ${String(payload.env)}, expected ${this.expectedEnv()})`,
      );
    }
    if (typeof payload.guestId !== "string" || payload.guestId.length === 0) {
      throw new JsonWebTokenError("Tone gate guest token missing guestId");
    }
    return payload as ToneGateGuestTokenPayload;
  }

  /** Resolve the guest id from a cookie token; never throws. */
  resolveGuestId(token: string | undefined): string | null {
    if (!token) return null;
    try {
      return this.verifyToken(token).guestId;
    } catch {
      return null;
    }
  }

  /** Mint a fresh opaque guest id. */
  createGuestId(): string {
    return randomUUID();
  }
}
