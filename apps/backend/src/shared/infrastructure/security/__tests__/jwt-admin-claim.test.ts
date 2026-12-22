/**
 * @file apps/backend/src/shared/infrastructure/security/__tests__/jwt-admin-claim.test.ts
 * @description Epic 47 / Story 47-9 prerequisite: the `isAdmin` claim on access tokens. A token minted
 * with `isAdmin: true` carries it; the default mint carries `false`; a token minted without the claim
 * (pre-existing tokens) verifies with `isAdmin` absent, which `AdminGuard` treats as non-admin.
 */
import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";

vi.mock("../../../config/index.js", () => ({
  config: { jwtSecret: "test-access-secret", jwtRefreshSecret: "test-refresh-secret" },
}));

import { JwtService } from "../JwtService.js";

describe("JwtService isAdmin claim (Epic 47 / Story 47-9)", () => {
  const service = new JwtService();

  it("carries isAdmin: true when minted for an admin", () => {
    const token = service.generateAccessToken("admin-1", true);
    const decoded = service.verifyAccessToken(token);
    expect(decoded.userId).toBe("admin-1");
    expect(decoded.isAdmin).toBe(true);
  });

  it("defaults the claim to false when no flag is passed", () => {
    const token = service.generateAccessToken("user-1");
    expect(service.verifyAccessToken(token).isAdmin).toBe(false);
  });

  it("verifies a pre-existing token without the claim with isAdmin absent", () => {
    const legacy = jwt.sign({ userId: "legacy-1", env: "production" }, "test-access-secret");
    const decoded = service.verifyAccessToken(legacy);
    expect(decoded.userId).toBe("legacy-1");
    expect(decoded.isAdmin).toBeUndefined();
  });
});
