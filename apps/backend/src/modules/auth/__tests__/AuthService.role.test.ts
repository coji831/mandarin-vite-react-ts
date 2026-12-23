/**
 * @file apps/backend/src/modules/auth/__tests__/AuthService.role.test.ts
 * @description Epic 48 / Story 48-1: the `role` column is the source of the access-token role claim on
 * login, register and refresh. Refresh re-reads the user, so a demoted admin loses ADMIN on the next
 * token. The response body never carries `role` or the interim `isAdmin` flag, and the GET /me
 * `isAdmin` field is derived from `role`.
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
  isAdmin: false,
  role: "LEARNER",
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

describe("AuthService role claim (Epic 48 / Story 48-1)", () => {
  it("mints the access token with role ADMIN on login for an admin row", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "ADMIN", isAdmin: true });
    await service.login("learner@example.com", "pw");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "ADMIN");
  });

  it("mints with role LEARNER on login for a learner row", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "LEARNER" });
    await service.login("learner@example.com", "pw");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "LEARNER");
  });

  it("re-reads the role on refresh and drops ADMIN for a demoted user", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "LEARNER" });
    await service.refresh("refresh-token");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "LEARNER");
  });

  it("keeps ADMIN on refresh for a user who is still an admin", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "ADMIN", isAdmin: true });
    await service.refresh("refresh-token");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "ADMIN");
  });

  it("rejects refresh with the invalid-session error when the user no longer exists", async () => {
    const { service, jwtService } = build(null);
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
  });

  it("rejects refresh with the invalid-session error for a soft-deleted admin", async () => {
    const { service, jwtService, repository } = build({
      ...BASE_USER,
      role: "ADMIN",
      isAdmin: true,
      deletedAt: new Date(0),
    });
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
    expect(repository.createSession).not.toHaveBeenCalled();
  });

  it("rejects refresh for a soft-deleted learner as well", async () => {
    const { service, jwtService } = build({
      ...BASE_USER,
      role: "LEARNER",
      deletedAt: new Date(0),
    });
    await expect(service.refresh("refresh-token")).rejects.toThrow("Invalid refresh token");
    expect(jwtService.generateAccessToken).not.toHaveBeenCalled();
  });

  it("omits role and isAdmin from the login response body while the token keeps the role", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "ADMIN", isAdmin: true });
    const result = await service.login("learner@example.com", "pw");
    expect(result.user).not.toHaveProperty("role");
    expect(result.user).not.toHaveProperty("isAdmin");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "ADMIN");
  });

  it("omits role and isAdmin from the register response body while the token keeps the role", async () => {
    const { service, jwtService } = build({ ...BASE_USER, role: "ADMIN", isAdmin: true }, null);
    const result = await service.register("learner@example.com", "pw");
    expect(result.user).not.toHaveProperty("role");
    expect(result.user).not.toHaveProperty("isAdmin");
    expect(jwtService.generateAccessToken).toHaveBeenCalledWith("user-1", "ADMIN");
  });

  it("derives the GET /me isAdmin flag from role ADMIN", async () => {
    const { service } = build({ ...BASE_USER, role: "ADMIN", isAdmin: false });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(true);
    expect(profile).not.toHaveProperty("passwordHash");
    expect(profile).not.toHaveProperty("role");
  });

  it("reports isAdmin false on GET /me for a soft-deleted admin", async () => {
    const { service } = build({
      ...BASE_USER,
      role: "ADMIN",
      isAdmin: true,
      deletedAt: new Date(0),
    });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(false);
  });

  it("reports isAdmin false on GET /me for a learner", async () => {
    const { service } = build({ ...BASE_USER, role: "LEARNER" });
    const profile = await service.getProfileWithRole("user-1");
    expect(profile?.isAdmin).toBe(false);
  });
});
