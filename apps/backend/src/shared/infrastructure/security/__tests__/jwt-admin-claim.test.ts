/**
 * @file apps/backend/src/shared/infrastructure/security/__tests__/jwt-admin-claim.test.ts
 * @description Epic 47 / Story 47-9 and Epic 48 / Story 48-1: the access-token role claim. A token minted
 * for an ADMIN carries `role: "ADMIN"` and `isAdmin: true`; the default mint carries `role: "LEARNER"`
 * and `isAdmin: false`; a token minted without the claims (pre-existing tokens) verifies with both
 * absent, which `AdminGuard` refuses.
 */
import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";

vi.mock("../../../config/index.js", () => ({
  config: { jwtSecret: "test-access-secret", jwtRefreshSecret: "test-refresh-secret" },
}));

import { JwtService } from "../JwtService.js";

describe("JwtService role claim (Epic 48 / Story 48-1)", () => {
  const service = new JwtService();

  it("carries role ADMIN and isAdmin true when minted for an admin", () => {
    const token = service.generateAccessToken("admin-1", "ADMIN");
    const decoded = service.verifyAccessToken(token);
    expect(decoded.userId).toBe("admin-1");
    expect(decoded.role).toBe("ADMIN");
    expect(decoded.isAdmin).toBe(true);
  });

  it("defaults the role to LEARNER and isAdmin to false when no role is passed", () => {
    const token = service.generateAccessToken("user-1");
    const decoded = service.verifyAccessToken(token);
    expect(decoded.role).toBe("LEARNER");
    expect(decoded.isAdmin).toBe(false);
  });

  it("carries role LEARNER and isAdmin false when minted for a learner", () => {
    const token = service.generateAccessToken("user-2", "LEARNER");
    const decoded = service.verifyAccessToken(token);
    expect(decoded.role).toBe("LEARNER");
    expect(decoded.isAdmin).toBe(false);
  });

  it("verifies a pre-existing token without the claims with role and isAdmin absent", () => {
    const legacy = jwt.sign({ userId: "legacy-1", env: "production" }, "test-access-secret");
    const decoded = service.verifyAccessToken(legacy);
    expect(decoded.userId).toBe("legacy-1");
    expect(decoded.role).toBeUndefined();
    expect(decoded.isAdmin).toBeUndefined();
  });
});
