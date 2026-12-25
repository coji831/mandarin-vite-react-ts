/**
 * @file apps/backend/src/shared/infrastructure/security/ToneGateTokenService.ts
 * @description Server-signed guest tone-gate token (Epic 29 / Story 29-4).
 *
 * Guests have no persisted learner row (`req.userId` is undefined), so a guest
 * pass is proven by a server-signed HttpOnly cookie `toneGateToken` whose
 * claims are `{ scope: "tone_gate", env }` and whose TTL is 24 hours
 * (`TONE_GATE_TOKEN_TTL_SECONDS = 86400`). The token is signed with the same
 * access-token secret through `JwtService.JWT_ACCESS_SECRET` and bound to the
 * deployment env (`APP_ENV ?? "production"`) exactly like `JwtService`.
 *
 * The `scope` claim prevents an access token (which has no scope) from being
 * replayed as a guest gate token. Issuance-on-pass (cookie set) belongs to
 * Story 29-3; this service provides sign/verify + the constant names.
 */

import jwt from "jsonwebtoken";
import { JwtService } from "./JwtService.js";

// jsonwebtoken@9 is CommonJS — destructure from default (same reason as JwtService).
const { JsonWebTokenError } = jwt;

/** HttpOnly cookie carrying the guest gate token. */
export const TONE_GATE_TOKEN_COOKIE = "toneGateToken";

/** Guest gate token lifetime — 24 hours (owner-approved 2026-12-14). */
export const TONE_GATE_TOKEN_TTL_SECONDS = 86400;

/** Scope claim value that distinguishes a gate token from an access token. */
export const TONE_GATE_TOKEN_SCOPE = "tone_gate";

export interface ToneGateTokenPayload {
  scope: typeof TONE_GATE_TOKEN_SCOPE;
  env: string;
  iat?: number;
  exp?: number;
}

export class ToneGateTokenService {
  constructor(private readonly jwtService: JwtService) {}

  /** Deployment env a token is bound to — same rule as `JwtService`. */
  private expectedEnv(): string {
    return process.env.APP_ENV ?? "production";
  }

  /** Sign a fresh guest tone-gate token (scope + env, 24 h TTL). */
  signToken(): string {
    return jwt.sign(
      { scope: TONE_GATE_TOKEN_SCOPE, env: this.expectedEnv() },
      this.jwtService.JWT_ACCESS_SECRET,
      { expiresIn: TONE_GATE_TOKEN_TTL_SECONDS },
    );
  }

  /**
   * Verify signature, TTL, scope and env claim.
   * Throws `TokenExpiredError` for expired tokens and `JsonWebTokenError` for
   * tampered/malformed/wrong-scope/wrong-env tokens.
   */
  verifyToken(token: string): ToneGateTokenPayload {
    const payload = jwt.verify(
      token,
      this.jwtService.JWT_ACCESS_SECRET,
    ) as Partial<ToneGateTokenPayload>;
    if (payload.scope !== TONE_GATE_TOKEN_SCOPE) {
      throw new JsonWebTokenError("Tone gate token scope mismatch");
    }
    if (payload.env !== this.expectedEnv()) {
      throw new JsonWebTokenError(
        `Tone gate token env claim does not match APP_ENV (got ${String(payload.env)}, expected ${this.expectedEnv()})`,
      );
    }
    return payload as ToneGateTokenPayload;
  }

  /** Safe boolean wrapper for the guard / status read — never throws. */
  isValidToken(token: string | undefined): boolean {
    if (!token) return false;
    try {
      this.verifyToken(token);
      return true;
    } catch {
      return false;
    }
  }
}
