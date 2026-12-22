/**
 * @file apps/backend/src/modules/auth/__tests__/AuthService.isAdmin.test.ts
 * @description Epic 47 / Story 47-9 prerequisite: the `isAdmin` role flag flows into the access token on
 * login and on refresh. Refresh re-reads the user, so a revoked admin does not keep the claim.
 */
import { describe, it, expect, vi } from "vitest";
import { AuthService } from "../services/AuthService.js";

const BASE_USER = {
  id: "user-1",
  email: "learner@example.com",
  passwordHash: "hash",
  displayName: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  deletedAt: null,
};

function build(
  user: Record<string, unknown> | null,
  existingByEmail: Record<string, unknown> | null = user,
) {
  const repository = {
    findUserByEmail: vi.fn().mockResolvedValue(existingByEmail),
    findUserById: vi.fn().mockResolvedValue(user),
    createUser: vi.fn().mockResolvedValue(user),
    findSessionByToken: vi.fn().mockResolvedValue({ expiresAt: new Date(Date.now() + 60_000) }),
    createSession: vi.fn().mockResolvedValue({}),
    deleteSession: vi.fn(),
    deleteSessionsByToken: vi.fn(),
  };
  const jwtService = {
    generateAccessToken: vi.fn().mockReturnValue("access"),
    generateRefreshToken: vi.fn().mockReturnValue("refresh"),
    verifyRefreshToken: vi.fn().mockReturnValue({ userId: "user-1" }),
    getRefreshTokenExpiration: vi.fn().mockReturnValue(new Date()),
  };
  const passwordService = {
    validatePassword: vi.fn(),
    hashPassword: vi.fn().mockResolvedValue("hash"),
    comparePassword: vi.fn().mockResolvedValue(true),
  };
  const activityService = { record: vi.fn() };
  const service = new AuthService(
    repository as never,
    jwtService as never,
    passwordService as never,
    activityService as never,
  );
  return { service, jwtService, repository };
}

describe("AuthService isAdmin claim (Epic 47 / Story 47-9)", () => {
  it("mints the access token with isAdmin true on login for an admin user", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: true });
    await service.login("learner@example.com", "pw");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", true);
  });

  it("mints with isAdmin false on login for a non-admin user", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: false });
    await service.login("learner@example.com", "pw");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", false);
  });

  it("re-reads the role on refresh and drops the claim for a demoted user", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: false });
    await service.refresh("refresh-token");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", false);
  });

  it("keeps the claim on refresh for a user who is still an admin", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: true });
    await service.refresh("refresh-token");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", true);
  });

  it("rejects refresh with the invalid-session error when the user no longer exists", async () => {
    const { service, jwtService } = build(null);
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
  });

  it("rejects refresh with the invalid-session error for a soft-deleted admin", async () => {
    const { service, jwtService, repository } = build({
      ...BASE_USER,
      isAdmin: true,
      deletedAt: new Date(0),
    });
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
    expect(repository.createSession).not.toHaveBeenCalled();
  });

  it("rejects refresh for a soft-deleted non-admin user as well", async () => {
    const { service, jwtService } = build({
      ...BASE_USER,
      isAdmin: false,
      deletedAt: new Date(0),
    });
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
  });

  it("omits isAdmin from the login response body while the token keeps the claim", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: true });
    const result = await service.login("learner@example.com", "pw");
    expect(result.user).not.toHaveProperty("isAdmin");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", true);
  });

  it("omits isAdmin from the register response body while the token keeps the claim", async () => {
    const { service, jwtService } = build({ ...BASE_USER, isAdmin: true }, null);
    const result = await service.register("learner@example.com", "pw");
    expect(result.user).not.toHaveProperty("isAdmin");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", true);
  });

  it("includes the isAdmin role flag on the GET /me profile for an admin", async () => {
    const { service } = build({ ...BASE_USER, isAdmin: true });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(true);
    expect(profile).not.toHaveProperty("passwordHash");
  });

  it("reports isAdmin false on the GET /me profile for a soft-deleted admin", async () => {
    const { service } = build({ ...BASE_USER, isAdmin: true, deletedAt: new Date(0) });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(false);
  });

  it("reports isAdmin false on the GET /me profile for a non-admin", async () => {
    const { service } = build({ ...BASE_USER, isAdmin: false });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(false);
  });
});
