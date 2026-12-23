/**
 * @file apps/backend/src/nest/guards/__tests__/deny-admin-study-write.guard.test.ts
 * @description Hermetic unit tests for DenyAdminStudyWriteGuard (Epic 48 / Story 48-2 AC1). No database,
 *   no HTTP: the guard is called with a hand-built ExecutionContext.
 *
 * Pins:
 *   - an ADMIN token on a study-write route is refused with 403 FORBIDDEN and the stable refusal payload;
 *   - a LEARNER token passes, and so does a guest (no req.user), so the guard never changes guest behaviour;
 *   - an excluded (non-study) route does not carry the guard, so an ADMIN token there is not refused by it.
 */
import { describe, it, expect } from "vitest";
import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException, Post, UseGuards } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import type { Request } from "express";
import {
  DenyAdminStudyWriteGuard,
  DENY_ADMIN_STUDY_WRITE_ERROR,
} from "../deny-admin-study-write.guard.js";

function createContext(req: Request): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}),
    }),
  } as unknown as ExecutionContext;
}

function requestWithUser(user: Record<string, unknown> | undefined): Request {
  return { user } as unknown as Request;
}

/** A study-write route, guarded the way the production controllers guard it. */
class StudyWriteRouteController {
  @Post("attempts")
  @UseGuards(DenyAdminStudyWriteGuard)
  write(): void {}
}

/** A non-study route (the login exclusion): no DenyAdminStudyWriteGuard on its handler. */
class ExcludedRouteController {
  @Post("login")
  login(): void {}
}

describe("DenyAdminStudyWriteGuard", () => {
  it("refuses an ADMIN token on a study-write route with 403 FORBIDDEN", () => {
    const guard = new DenyAdminStudyWriteGuard();
    const ctx = createContext(requestWithUser({ userId: "admin-1", role: "ADMIN" }));

    let thrown: unknown;
    try {
      guard.canActivate(ctx);
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(ForbiddenException);
    expect((thrown as ForbiddenException).getStatus()).toBe(403);
    expect((thrown as ForbiddenException).getResponse()).toEqual(DENY_ADMIN_STUDY_WRITE_ERROR);
    expect(DENY_ADMIN_STUDY_WRITE_ERROR.code).toBe("FORBIDDEN");
    expect(
      DENY_ADMIN_STUDY_WRITE_ERROR.message.startsWith("Failed to write personal study state:"),
    ).toBe(true);
  });

  it("lets a LEARNER token through", () => {
    const guard = new DenyAdminStudyWriteGuard();
    const ctx = createContext(requestWithUser({ userId: "learner-1", role: "LEARNER" }));

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("lets a guest through when no req.user is attached", () => {
    const guard = new DenyAdminStudyWriteGuard();
    const ctx = createContext(requestWithUser(undefined));

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("is attached to a study-write route handler", () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, StudyWriteRouteController.prototype.write);

    expect(guards).toEqual([DenyAdminStudyWriteGuard]);
  });

  it("is not attached to an excluded route, so an ADMIN token there is not refused by this guard", () => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, ExcludedRouteController.prototype.login);

    expect(guards).toBeUndefined();
  });
});
