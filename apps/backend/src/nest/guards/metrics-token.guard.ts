/**
 * @file apps/backend/src/nest/guards/metrics-token.guard.ts
 * @description Bearer guard for `GET /api/v1/ai/cost` (Epic 34 / Story 34-10),
 *   mirroring the `GET /v1/metrics` token semantics:
 *   - `METRICS_TOKEN` unset/empty → 404 `{ code: "NOT_FOUND", message:
 *     "Failed to get AI cost" }` (the surface stays dark; no default secret);
 *   - missing/malformed/wrong `Authorization: Bearer <token>` → 401
 *     `{ code: "METRICS_UNAUTHORIZED", message: "Unauthorized" }`;
 *   - valid token → allowed.
 *
 * Token comparison is constant-time over SHA-256 digests (unequal lengths
 * still compare without short-circuiting). The token is never logged. The
 * expected token is injected via `METRICS_TOKEN_CONFIG` (sourced from
 * `config.observability.metricsToken` in `AiModule`); a missing provider falls
 * back to the same config value.
 */

import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { config } from "../../shared/config/index.js";

export const METRICS_TOKEN_CONFIG = "METRICS_TOKEN_CONFIG";

export interface MetricsTokenConfig {
  metricsToken: string | null;
}

const BEARER_HEADER_PATTERN = /^Bearer\s+(\S+)$/i;

function extractBearerToken(header: string | undefined): string | null {
  if (typeof header !== "string") return null;
  const match = BEARER_HEADER_PATTERN.exec(header.trim());
  return match ? match[1] : null;
}

function tokensMatch(presented: string, expected: string): boolean {
  const presentedDigest = createHash("sha256").update(presented, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(presentedDigest, expectedDigest);
}

@Injectable()
export class MetricsTokenGuard implements CanActivate {
  constructor(
    @Optional()
    @Inject(METRICS_TOKEN_CONFIG)
    private readonly configValue?: MetricsTokenConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const expectedToken = this.configValue
      ? this.configValue.metricsToken
      : config.observability.metricsToken;

    if (!expectedToken) {
      throw new NotFoundException({
        code: "NOT_FOUND",
        message: "Failed to get AI cost",
      });
    }

    const req = context.switchToHttp().getRequest<Request>();
    const presentedToken = extractBearerToken(req.headers.authorization);
    if (presentedToken === null || !tokensMatch(presentedToken, expectedToken)) {
      throw new UnauthorizedException({
        code: "METRICS_UNAUTHORIZED",
        message: "Unauthorized",
      });
    }

    return true;
  }
}
