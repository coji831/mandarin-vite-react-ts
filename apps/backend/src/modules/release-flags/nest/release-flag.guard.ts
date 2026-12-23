/**
 * @file apps/backend/src/modules/release-flags/nest/release-flag.guard.ts
 * @description Epic 48 / Story 48-4: `ReleaseFlagGuard` evaluates the route's release flag on the
 *   server. A flag that is off, unknown, unreadable or without a row refuses the request with 404,
 *   so the surface is absent: the prior behaviour.
 *
 *   Contract:
 *   - Must run AFTER an auth guard (`AuthGuard`, `OptionalAuthGuard` or `RequireAuthGuard`). The
 *     actor is `req.user.userId`, set from the verified token only.
 *   - No `@RequireReleaseFlag` on the route is a wiring error and throws (fail fast).
 *   - Client-supplied values (headers, query, body, cookies) are never read.
 *
 *   Error body is serialized by the global `AppExceptionFilter` into `{ code, message, requestId }`.
 */

import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { ReleaseFlagEvaluator } from "../services/release-flag.evaluator.js";
import { RELEASE_FLAG_METADATA } from "./release-flag.decorator.js";
import { isReleaseFlagKey } from "../types/release-flags.js";

export const RELEASE_FLAG_OFF_ERROR = {
  code: "NOT_FOUND",
  message: "Failed to access feature: not available",
} as const;

@Injectable()
export class ReleaseFlagGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ReleaseFlagEvaluator) private readonly evaluator: ReleaseFlagEvaluator,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const flagKey = this.reflector.getAllAndOverride<unknown>(RELEASE_FLAG_METADATA, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!isReleaseFlagKey(flagKey)) {
      throw new Error(
        "Failed to evaluate release feature flag: route has no valid @RequireReleaseFlag",
      );
    }

    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as { userId?: unknown } | undefined;
    const userId = user && typeof user.userId === "string" ? user.userId : null;

    const enabled = await this.evaluator.isEnabled(flagKey, { userId });
    if (!enabled) {
      throw new NotFoundException(RELEASE_FLAG_OFF_ERROR);
    }
    return true;
  }
}
