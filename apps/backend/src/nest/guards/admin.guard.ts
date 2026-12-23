/**
 * @file apps/backend/src/nest/guards/admin.guard.ts
 * @description NestJS `AdminGuard` (Epic 47 / Story 47-9 prerequisite). Refuses any request whose
 * verified access token does not carry the admin claim.
 *
 * Contract:
 *   - Must run AFTER an auth guard (`AuthGuard` or `RequireAuthGuard`), which attaches `req.user`.
 *     A missing token is therefore refused by the auth guard first (401). This guard still refuses
 *     defensively (401 `MISSING_TOKEN`) if it ever runs without an attached user.
 *   - Token whose `role` claim is absent or not `"ADMIN"` → 403 `FORBIDDEN`. The `role` claim is the
 *     source of truth (Epic 48 / Story 48-1); the interim `isAdmin` claim is not read here.
 *   - Token whose `role` is `"ADMIN"` → allowed.
 *
 * Error bodies are serialized by the global `AppExceptionFilter` into `{ code, message, requestId }`.
 */

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AUTH_GUARD_ERRORS } from "./auth-guard.shared.js";

export const ADMIN_FORBIDDEN_ERROR = {
  code: "FORBIDDEN",
  message: "Failed to access admin resource: admin role required",
} as const;

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as { userId?: unknown; role?: unknown } | undefined;

    if (!user || typeof user.userId !== "string") {
      throw new UnauthorizedException(AUTH_GUARD_ERRORS.missing);
    }

    if (user.role !== "ADMIN") {
      throw new ForbiddenException(ADMIN_FORBIDDEN_ERROR);
    }

    return true;
  }
}
