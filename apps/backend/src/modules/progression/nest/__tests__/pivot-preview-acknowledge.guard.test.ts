/**
 * @file apps/backend/src/modules/progression/nest/__tests__/pivot-preview-acknowledge.guard.test.ts
 * @description Epic 40 / Story 40-6: `POST /v1/progression/pivot-preview/acknowledge` is
 * `requireAuth`. The handler carries `RequireAuthGuard`, and a guest request with no token is
 * rejected with 401 `AUTH_REQUIRED` before the handler (and any write) runs.
 */
import { describe, it, expect, vi } from "vitest";
import { UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import { ProgressionNestController } from "../progression-nest.controller.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";

function contextFor(req: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe("POST /v1/progression/pivot-preview/acknowledge — guest rejection (Epic 40 / Story 40-6)", () => {
  it("the handler is guarded by RequireAuthGuard (not OptionalAuthGuard)", () => {
    const guards: unknown[] =
      Reflect.getMetadata(
        "__guards__",
        ProgressionNestController.prototype.acknowledgePivotPreview,
      ) ?? [];

    expect(guards).toContain(RequireAuthGuard);
  });

  it("a guest request with no token is rejected with 401 and never reaches the service", () => {
    const jwtService = { verifyAccessToken: vi.fn() };
    const guard = new RequireAuthGuard(jwtService as never);
    const guestReq = { headers: {}, cookies: {} };

    expect(() => guard.canActivate(contextFor(guestReq))).toThrow(UnauthorizedException);
    expect(jwtService.verifyAccessToken).not.toHaveBeenCalled();
  });
});
