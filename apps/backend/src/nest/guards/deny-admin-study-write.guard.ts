/**
 * @file apps/backend/src/nest/guards/deny-admin-study-write.guard.ts
 * @description NestJS `DenyAdminStudyWriteGuard` (Epic 48 / Story 48-2 AC1). Refuses a learner write
 *   route when the verified access token carries the ADMIN role. An admin is an operator identity,
 *   not a learner, so an admin token must not mutate personal study state (SRS, attempts, progress,
 *   saved items, mnemonics, preferences).
 *
 * Contract:
 *   - Must run AFTER the auth guard on the same handler (`RequireAuthGuard` or `OptionalAuthGuard`),
 *     which attaches `req.user`. A guest (no `req.user`) is allowed through, so the guard never
 *     changes guest behaviour; the auth guard decides whether a guest may write at all.
 *   - `req.user.role === "ADMIN"` → 403 `FORBIDDEN`. The `role` claim is the source of truth
 *     (Story 48-1); the interim `isAdmin` claim is not read here.
 *
 * Error bodies are serialized by the global `AppExceptionFilter` into `{ code, message, requestId }`.
 */

import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import type { Request } from "express";

export const DENY_ADMIN_STUDY_WRITE_ERROR = {
  code: "FORBIDDEN",
  message: "Failed to write personal study state: admin role cannot write learner data",
} as const;

@Injectable()
export class DenyAdminStudyWriteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as { role?: unknown } | undefined;

    if (user?.role === "ADMIN") {
      throw new ForbiddenException(DENY_ADMIN_STUDY_WRITE_ERROR);
    }

    return true;
  }
}
