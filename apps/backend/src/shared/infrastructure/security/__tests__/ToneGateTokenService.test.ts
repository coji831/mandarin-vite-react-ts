/**
 * @file apps/backend/src/shared/infrastructure/security/__tests__/ToneGateTokenService.test.ts
 * @description Unit tests for the server-signed guest tone-gate token
 *   (Epic 29 / Story 29-4): scope + env claims, 24 h TTL, tampered / expired /
 *   wrong-scope / wrong-env rejection.
 */
import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { JwtService } from "../JwtService.js";
import {
  TONE_GATE_TOKEN_COOKIE,
  TONE_GATE_TOKEN_SCOPE,
  TONE_GATE_TOKEN_TTL_SECONDS,
  ToneGateTokenService,
} from "../ToneGateTokenService.js";

const jwtService = new JwtService();
const tokenService = new ToneGateTokenService(jwtService);
const EXPECTED_ENV = process.env.APP_ENV ?? "production";

describe("ToneGateTokenService (Story 29-4)", () => {
  it("pins the owner-approved cookie name and 24 h TTL", () => {
    expect(TONE_GATE_TOKEN_COOKIE).toBe("toneGateToken");
    expect(TONE_GATE_TOKEN_TTL_SECONDS).toBe(86400);
    expect(TONE_GATE_TOKEN_SCOPE).toBe("tone_gate");
  });

  it("signs a token with scope + env claims and a 24 h lifetime", () => {
    const token = tokenService.signToken();
    const decoded = jwt.decode(token) as { scope: string; env: string; iat: number; exp: number };

    expect(decoded.scope).toBe("tone_gate");
    expect(decoded.env).toBe(EXPECTED_ENV);
    expect(decoded.exp - decoded.iat).toBe(TONE_GATE_TOKEN_TTL_SECONDS);
    expect(tokenService.verifyToken(token)).toMatchObject({
      scope: "tone_gate",
      env: EXPECTED_ENV,
    });
  });

  it("rejects a tampered signature", () => {
    const token = tokenService.signToken();
    const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;

    expect(() => tokenService.verifyToken(tampered)).toThrow();
    expect(tokenService.isValidToken(tampered)).toBe(false);
  });

  it("rejects an expired token", () => {
    const expired = jwt.sign(
      { scope: TONE_GATE_TOKEN_SCOPE, env: EXPECTED_ENV },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: -1 },
    );

    expect(() => tokenService.verifyToken(expired)).toThrow();
    expect(tokenService.isValidToken(expired)).toBe(false);
  });

  it("rejects an access token (missing tone_gate scope)", () => {
    const accessToken = jwtService.generateAccessToken("user-1");

    expect(() => tokenService.verifyToken(accessToken)).toThrow(/scope/i);
    expect(tokenService.isValidToken(accessToken)).toBe(false);
  });

  it("rejects a token minted for a different deployment env", () => {
    const wrongEnv = jwt.sign(
      { scope: TONE_GATE_TOKEN_SCOPE, env: `${EXPECTED_ENV}-other` },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: 60 },
    );

    expect(() => tokenService.verifyToken(wrongEnv)).toThrow(/env/i);
    expect(tokenService.isValidToken(wrongEnv)).toBe(false);
  });

  it("returns false for missing or garbage tokens without throwing", () => {
    expect(tokenService.isValidToken(undefined)).toBe(false);
    expect(tokenService.isValidToken("")).toBe(false);
    expect(tokenService.isValidToken("not.a.jwt")).toBe(false);
  });
});
