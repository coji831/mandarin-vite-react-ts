/**
 * @file apps/backend/src/modules/release-flags/__tests__/release-flag-guard.test.ts
 * @description Epic 48 / Story 48-4: unit tests for `ReleaseFlagGuard`. Covers: a route without a
 *   valid `@RequireReleaseFlag` is a wiring error, OFF refuses with 404, ON allows, and the actor is
 *   read only from the verified `req.user` (client-supplied `userId` values are ignored).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NotFoundException, type ExecutionContext } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";

vi.mock("../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() })),
}));

import { ReleaseFlagGuard, RELEASE_FLAG_OFF_ERROR } from "../nest/release-flag.guard.js";
import type { ReleaseFlagEvaluator } from "../services/release-flag.evaluator.js";

function makeContext(req: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe("ReleaseFlagGuard (Story 48-4)", () => {
  let flagKey: unknown;
  let evaluator: { isEnabled: ReturnType<typeof vi.fn> };
  let guard: ReleaseFlagGuard;

  beforeEach(() => {
    flagKey = "bridge_enabled";
    evaluator = { isEnabled: vi.fn() };
    const reflector = { getAllAndOverride: vi.fn(() => flagKey) } as unknown as Reflector;
    guard = new ReleaseFlagGuard(reflector, evaluator as unknown as ReleaseFlagEvaluator);
  });

  it("refuses a route with no @RequireReleaseFlag as a wiring error", async () => {
    flagKey = undefined;
    await expect(guard.canActivate(makeContext({}))).rejects.toThrow(
      "Failed to evaluate release feature flag: route has no valid @RequireReleaseFlag",
    );
    expect(evaluator.isEnabled).not.toHaveBeenCalled();
  });

  it("refuses a route whose declared flag is not a known key", async () => {
    flagKey = "not_a_flag";
    await expect(guard.canActivate(makeContext({}))).rejects.toThrow(
      "Failed to evaluate release feature flag",
    );
  });

  it("returns 404 with the not-available body when the flag evaluates OFF", async () => {
    evaluator.isEnabled.mockResolvedValue(false);
    const error = await guard
      .canActivate(makeContext({ user: { userId: "user-1" } }))
      .catch((e) => e);
    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toEqual(RELEASE_FLAG_OFF_ERROR);
  });

  it("allows the request when the flag evaluates ON", async () => {
    evaluator.isEnabled.mockResolvedValue(true);
    await expect(guard.canActivate(makeContext({ user: { userId: "user-1" } }))).resolves.toBe(
      true,
    );
  });

  it("takes the actor only from the verified req.user, ignoring client-supplied user ids", async () => {
    evaluator.isEnabled.mockResolvedValue(false);
    const req = {
      user: { userId: "user-1" },
      userId: "user-2",
      headers: { "x-user-id": "user-2" },
      query: { userId: "user-2" },
      body: { userId: "user-2" },
    };
    await guard.canActivate(makeContext(req)).catch(() => undefined);
    expect(evaluator.isEnabled).toHaveBeenCalledWith("bridge_enabled", { userId: "user-1" });
  });

  it("evaluates a request without a verified user as a guest (userId null)", async () => {
    evaluator.isEnabled.mockResolvedValue(false);
    await guard
      .canActivate(makeContext({ headers: { "x-user-id": "user-2" } }))
      .catch(() => undefined);
    expect(evaluator.isEnabled).toHaveBeenCalledWith("bridge_enabled", { userId: null });
  });
});
