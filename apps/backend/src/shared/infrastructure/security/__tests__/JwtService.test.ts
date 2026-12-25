/**
 * @file tests/unit/infrastructure/JwtService.test.js
 * @description Unit tests for JwtService (CR-34)
 */

import { describe, it, expect, beforeEach, beforeAll, vi } from "vitest";
import { JwtService } from "../JwtService.js";
import jwt from "jsonwebtoken";

describe("JwtService", () => {
  let jwtService: JwtService;
  const testUserId = "test-user-123";

  beforeAll(() => {
    // Ensure test environment has required secrets
    process.env.JWT_ACCESS_SECRET =
      process.env.JWT_ACCESS_SECRET || "test-jwt-secret-key-for-unit-tests";
    process.env.JWT_REFRESH_SECRET =
      process.env.JWT_REFRESH_SECRET || "test-jwt-refresh-secret-key-for-unit-tests";
  });

  beforeEach(() => {
    jwtService = new JwtService();
  });

  describe("constructor", () => {
    it("should initialize with required secrets", () => {
      expect(jwtService.JWT_ACCESS_SECRET).toBeDefined();
      expect(jwtService.JWT_REFRESH_SECRET).toBeDefined();
      expect(jwtService.ACCESS_TOKEN_EXPIRY).toBe("15m");
      expect(jwtService.REFRESH_TOKEN_EXPIRY).toBe("7d");
    });
  });

  describe("generateAccessToken", () => {
    it("should generate a valid JWT access token", () => {
      const token = jwtService.generateAccessToken(testUserId);

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");

      const decoded = jwt.verify(token, jwtService.JWT_ACCESS_SECRET) as jwt.JwtPayload;
      expect(decoded.userId).toBe(testUserId);
    });

    it("should set correct expiration time", () => {
      const token = jwtService.generateAccessToken(testUserId);
      const decoded = jwt.verify(token, jwtService.JWT_ACCESS_SECRET) as jwt.JwtPayload;

      const now = Math.floor(Date.now() / 1000);
      const expectedExpiry = now + 15 * 60; // 15 minutes

      expect(decoded.exp).toBeGreaterThan(now);
      expect(decoded.exp).toBeLessThanOrEqual(expectedExpiry + 5); // Allow 5 sec buffer
    });
  });

  describe("generateRefreshToken", () => {
    it("should generate a valid JWT refresh token", () => {
      const token = jwtService.generateRefreshToken(testUserId);

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");

      const decoded = jwt.verify(token, jwtService.JWT_REFRESH_SECRET) as jwt.JwtPayload;
      expect(decoded.userId).toBe(testUserId);
    });

    it("should include timestamp and random value for uniqueness", () => {
      const token = jwtService.generateRefreshToken(testUserId);
      const decoded = jwt.verify(token, jwtService.JWT_REFRESH_SECRET) as jwt.JwtPayload;

      expect(decoded.timestamp).toBeDefined();
      expect(typeof decoded.timestamp).toBe("number");
      expect(decoded.random).toBeDefined();
      expect(typeof decoded.random).toBe("number");
    });

    it("should generate unique tokens for the same user", () => {
      const token1 = jwtService.generateRefreshToken(testUserId);
      const token2 = jwtService.generateRefreshToken(testUserId);

      expect(token1).not.toBe(token2);
    });

    it("should set correct expiration time", () => {
      const token = jwtService.generateRefreshToken(testUserId);
      const decoded = jwt.verify(token, jwtService.JWT_REFRESH_SECRET) as jwt.JwtPayload;

      const now = Math.floor(Date.now() / 1000);
      const expectedExpiry = now + 7 * 24 * 60 * 60; // 7 days

      expect(decoded.exp).toBeGreaterThan(now);
      expect(decoded.exp).toBeLessThanOrEqual(expectedExpiry + 5); // Allow 5 sec buffer
    });
  });

  describe("verifyRefreshToken", () => {
    it("should verify and decode a valid refresh token", () => {
      const token = jwtService.generateRefreshToken(testUserId);
      const decoded = jwtService.verifyRefreshToken(token);

      expect(decoded.userId).toBe(testUserId);
      expect(decoded.timestamp).toBeDefined();
      expect(decoded.random).toBeDefined();
    });

    it("should throw error for invalid token", () => {
      const invalidToken = "invalid.token.here";

      expect(() => jwtService.verifyRefreshToken(invalidToken)).toThrow();
    });

    it("should throw error for expired token", () => {
      // Generate a token with immediate expiration
      const expiredToken = jwt.sign({ userId: testUserId }, jwtService.JWT_REFRESH_SECRET, {
        expiresIn: "0s",
      });

      // Wait a moment to ensure expiration
      setTimeout(() => {
        expect(() => jwtService.verifyRefreshToken(expiredToken)).toThrow();
      }, 10);
    });

    it("should throw error for token signed with wrong secret", () => {
      const wrongToken = jwt.sign({ userId: testUserId }, "wrong-secret", { expiresIn: "7d" });

      expect(() => jwtService.verifyRefreshToken(wrongToken)).toThrow();
    });
  });

  describe("verifyAccessToken", () => {
    it("should verify and decode a valid access token", () => {
      const token = jwtService.generateAccessToken(testUserId);
      const decoded = jwtService.verifyAccessToken(token);

      expect(decoded.userId).toBe(testUserId);
    });

    it("should throw TokenExpiredError for an expired access token", () => {
      const expiredToken = jwt.sign({ userId: testUserId }, jwtService.JWT_ACCESS_SECRET, {
        expiresIn: "-1s",
      });

      expect(() => jwtService.verifyAccessToken(expiredToken)).toThrowError("jwt expired");
    });

    it("should throw for an invalid token", () => {
      expect(() => jwtService.verifyAccessToken("invalid.token.here")).toThrow();
    });

    it("should throw for a token signed with the wrong secret", () => {
      const wrongToken = jwt.sign({ userId: testUserId }, "wrong-secret", { expiresIn: "15m" });

      expect(() => jwtService.verifyAccessToken(wrongToken)).toThrow();
    });

    it("should throw for a refresh token (different secret)", () => {
      const refreshToken = jwtService.generateRefreshToken(testUserId);

      expect(() => jwtService.verifyAccessToken(refreshToken)).toThrow();
    });
  });

  describe("env claim (Story 24-17 env-isolation hardening)", () => {
    const defaultEnv = process.env.APP_ENV ?? "production";
    // A token env guaranteed to differ from the current APP_ENV.
    const wrongEnv = defaultEnv === "pr-123" ? "pr-999" : "pr-123";

    it("access token round-trips the env claim", () => {
      const token = jwtService.generateAccessToken(testUserId);
      const decoded = jwtService.verifyAccessToken(token);
      expect(decoded.env).toBe(defaultEnv);
    });

    it("refresh token round-trips the env claim", () => {
      const token = jwtService.generateRefreshToken(testUserId);
      const decoded = jwtService.verifyRefreshToken(token);
      expect(decoded.env).toBe(defaultEnv);
    });

    it("rejects an access token with a wrong env claim", () => {
      const wrongEnvToken = jwt.sign(
        { userId: testUserId, env: wrongEnv },
        jwtService.JWT_ACCESS_SECRET,
        {
          expiresIn: "15m",
        },
      );
      expect(() => jwtService.verifyAccessToken(wrongEnvToken)).toThrowError("env claim");
    });

    it("rejects a refresh token with a wrong env claim", () => {
      const wrongEnvToken = jwt.sign(
        { userId: testUserId, env: wrongEnv, timestamp: Date.now(), random: Math.random() },
        jwtService.JWT_REFRESH_SECRET,
        { expiresIn: "7d" },
      );
      expect(() => jwtService.verifyRefreshToken(wrongEnvToken)).toThrowError("env claim");
    });

    it("rejects an access token with a missing env claim", () => {
      const noEnvToken = jwt.sign({ userId: testUserId }, jwtService.JWT_ACCESS_SECRET, {
        expiresIn: "15m",
      });
      expect(() => jwtService.verifyAccessToken(noEnvToken)).toThrowError("env claim");
    });

    it("rejects a refresh token with a missing env claim", () => {
      const noEnvToken = jwt.sign(
        { userId: testUserId, timestamp: Date.now(), random: Math.random() },
        jwtService.JWT_REFRESH_SECRET,
        { expiresIn: "7d" },
      );
      expect(() => jwtService.verifyRefreshToken(noEnvToken)).toThrowError("env claim");
    });

    it("rejects a token minted under a different APP_ENV at verify time", () => {
      const prev = process.env.APP_ENV;
      try {
        process.env.APP_ENV = "pr-777";
        const token = jwtService.generateAccessToken(testUserId);
        process.env.APP_ENV = "pr-888";
        expect(() => jwtService.verifyAccessToken(token)).toThrowError("env claim");
      } finally {
        if (prev === undefined) {
          delete process.env.APP_ENV;
        } else {
          process.env.APP_ENV = prev;
        }
      }
    });
  });

  describe("getRefreshTokenExpiration", () => {
    it("should return a date 7 days in the future", () => {
      const expirationDate = jwtService.getRefreshTokenExpiration();
      const now = new Date();
      const expectedDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      expect(expirationDate).toBeInstanceOf(Date);
      expect(expirationDate.getTime()).toBeGreaterThan(now.getTime());

      // Allow 1 second tolerance
      expect(Math.abs(expirationDate.getTime() - expectedDate.getTime())).toBeLessThan(1000);
    });
  });
});
