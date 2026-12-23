/**
 * @file apps/backend/src/modules/auth/__tests__/AuthService.sanitize.test.ts
 * @description Epic 48 / Story 48-3 regression guard: the encrypted profile column never reaches a client.
 * Every AuthService method that returns a user (register, login, GET /me profile) must return only the
 * allow-listed `SanitizedUser` fields, even when the row carries an `encryptedPiiProfile` value.
 */
import { describe, it, expect, vi } from "vitest";
import { AuthService } from "../services/AuthService.js";

const SANITIZED_USER_KEYS = ["createdAt", "displayName", "email", "id", "updatedAt"];

const USER_ROW = {
  id: "user-1",
  email: "learner@example.com",
  passwordHash: "hash",
  displayName: "Learner",
  isAdmin: false,
  role: "LEARNER",
  encryptedPiiProfile: "v1:c2FsdA==:Y2lwaGVydGV4dA==",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  deletedAt: null,
};

function build(user: Record<string, unknown>, existingByEmail: Record<string, unknown> | null) {
  const repository = {
    findUserByEmail: vi.fn().mockResolvedValue(existingByEmail),
    findUserById: vi.fn().mockResolvedValue(user),
    createUser: vi.fn().mockResolvedValue(user),
    findSessionByToken: vi
      .fn()
      .mockResolvedValue({ id: "session-1", expiresAt: new Date(Date.now() + 60_000) }),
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
  return { service };
}

describe("AuthService user responses never carry encryptedPiiProfile (Epic 48 / Story 48-3)", () => {
  it("register returns only the sanitized user fields", async () => {
    const { service } = build(USER_ROW, null);
    const result = await service.register("learner@example.com", "ValidPass123", "Learner");
    expect(Object.keys(result.user).sort()).toEqual(SANITIZED_USER_KEYS);
    expect(result.user).not.toHaveProperty("encryptedPiiProfile");
  });

  it("login returns only the sanitized user fields", async () => {
    const { service } = build(USER_ROW, USER_ROW);
    const result = await service.login("learner@example.com", "ValidPass123");
    expect(Object.keys(result.user).sort()).toEqual(SANITIZED_USER_KEYS);
    expect(result.user).not.toHaveProperty("encryptedPiiProfile");
  });

  it("GET /me profile returns only the sanitized user fields plus isAdmin", async () => {
    const { service } = build(USER_ROW, USER_ROW);
    const profile = await service.getProfileWithRole("user-1");
    expect(Object.keys(profile ?? {}).sort()).toEqual([...SANITIZED_USER_KEYS, "isAdmin"].sort());
    expect(profile).not.toHaveProperty("encryptedPiiProfile");
  });

  it("refresh returns tokens only and no user object", async () => {
    const { service } = build(USER_ROW, USER_ROW);
    const tokens = await service.refresh("refresh-token");
    expect(Object.keys(tokens).sort()).toEqual(["accessToken", "refreshToken"]);
  });
});
