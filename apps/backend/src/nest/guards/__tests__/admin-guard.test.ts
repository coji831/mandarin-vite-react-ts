/**
 * @file apps/backend/src/nest/guards/__tests__/admin-guard.test.ts
 * @description Epic 47 / Story 47-9 prerequisite: unit tests for `AdminGuard`. Non-admin tokens are
 * refused with 403 FORBIDDEN, admin tokens are allowed, and a request with no attached user is refused
 * with 401. The last case composes `AuthGuard` with `AdminGuard`: a request with no token is refused
 * by the auth guard before the admin check runs.
 */
import { describe, it, expect, vi } from "vitest";
import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { AdminGuard, ADMIN_FORBIDDEN_ERROR } from "../admin.guard.js";
import { AuthGuard } from "../auth-guard.js";
import type { JwtService } from "../../../shared/infrastructure/security/JwtService.js";

function contextOf(req: Request): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => ({}) }),
  } as unknown as ExecutionContext;
}

function requestWithUser(user?: Record<string, unknown>): Request {
  return { headers: {}, cookies: {}, user, userId: user?.userId } as unknown as Request;
}

async function captureError(fn: () => unknown): Promise<unknown> {
  try {
    await fn();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe("AdminGuard (Epic 47 / Story 47-9)", () => {
  const guard = new AdminGuard();

  it("refuses a non-admin token with 403 FORBIDDEN", async () => {
    const req = requestWithUser({ userId: "user-1", isAdmin: false });
    const error = await captureError(() => guard.canActivate(contextOf(req)));
    expect(error).toBeInstanceOf(ForbiddenException);
    expect((error as ForbiddenException).getResponse()).toEqual(ADMIN_FORBIDDEN_ERROR);
    expect(ADMIN_FORBIDDEN_ERROR.code).toBe("FORBIDDEN");
    expect(ADMIN_FORBIDDEN_ERROR.message).toBe(
      "Failed to access admin resource: admin role required",
    );
  });

  it("refuses a token with no isAdmin claim (absent defaults to non-admin)", async () => {
    const req = requestWithUser({ userId: "user-2" });
    const error = await captureError(() => guard.canActivate(contextOf(req)));
    expect(error).toBeInstanceOf(ForbiddenException);
  });

  it("refuses a truthy but non-boolean isAdmin claim", async () => {
    const req = requestWithUser({ userId: "user-3", isAdmin: "true" });
    const error = await captureError(() => guard.canActivate(contextOf(req)));
    expect(error).toBeInstanceOf(ForbiddenException);
  });

  it("allows an admin token", () => {
    const req = requestWithUser({ userId: "admin-1", isAdmin: true });
    expect(guard.canActivate(contextOf(req))).toBe(true);
  });

  it("refuses with 401 when no user was attached by an auth guard", async () => {
    const error = await captureError(() => guard.canActivate(contextOf(requestWithUser())));
    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it("refuses a request with no token at the auth guard before the admin check runs", async () => {
    const verifyAccessToken = vi.fn();
    const authGuard = new AuthGuard({ verifyAccessToken } as unknown as JwtService);
    const req = requestWithUser();
    const adminCheck = vi.spyOn(guard, "canActivate");

    const error = await captureError(() => authGuard.canActivate(contextOf(req)));

    expect(error).toBeInstanceOf(UnauthorizedException);
    expect((error as UnauthorizedException).getResponse()).toEqual({
      code: "MISSING_TOKEN",
      message: "Access token is required",
    });
    expect(verifyAccessToken).not.toHaveBeenCalled();
    expect(adminCheck).not.toHaveBeenCalled();
  });
});
