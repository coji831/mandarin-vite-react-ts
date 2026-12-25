/**
 * @file apps/backend/src/shared/infrastructure/security/__tests__/ToneGateGuestIdentityService.test.ts
 * @description Unit tests for the server-signed guest identity cookie
 *   (Epic 31 / Story 31-5): scope + env + guestId claims, 30-day TTL,
 *   tampered / expired / wrong-scope / wrong-env rejection and safe
 *   resolution.
 */
import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { JwtService } from "../JwtService.js";
import {
  TONE_GATE_GUEST_COOKIE,
  TONE_GATE_GUEST_SCOPE,
  TONE_GATE_GUEST_TTL_SECONDS,
  ToneGateGuestIdentityService,
} from "../ToneGateGuestIdentityService.js";

const jwtService = new JwtService();
const identity = new ToneGateGuestIdentityService(jwtService);
const EXPECTED_ENV = process.env.APP_ENV ?? "production";

describe("ToneGateGuestIdentityService (Story 31-5)", () => {
  it("pins the cookie name, scope and 30-day TTL", () => {
    expect(TONE_GATE_GUEST_COOKIE).toBe("toneGateGuest");
    expect(TONE_GATE_GUEST_TTL_SECONDS).toBe(30 * 24 * 60 * 60);
    expect(TONE_GATE_GUEST_SCOPE).toBe("tone_gate_guest");
  });

  it("signs and verifies a token that round-trips the guestId", () => {
    const token = identity.signToken("guest-123");
    const decoded = jwt.decode(token) as {
      scope: string;
      env: string;
      guestId: string;
      iat: number;
      exp: number;
    };

    expect(decoded.scope).toBe("tone_gate_guest");
    expect(decoded.env).toBe(EXPECTED_ENV);
    expect(decoded.guestId).toBe("guest-123");
    expect(decoded.exp - decoded.iat).toBe(TONE_GATE_GUEST_TTL_SECONDS);
    expect(identity.verifyToken(token)).toMatchObject({
      scope: "tone_gate_guest",
      env: EXPECTED_ENV,
      guestId: "guest-123",
    });
  });

  it("rejects a tampered signature", () => {
    const token = identity.signToken("guest-123");
    const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;

    expect(() => identity.verifyToken(tampered)).toThrow();
    expect(identity.resolveGuestId(tampered)).toBeNull();
  });

  it("rejects a token minted for another scope", () => {
    const wrongScope = jwt.sign(
      { scope: "tone_gate", env: EXPECTED_ENV, guestId: "guest-123" },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: 60 },
    );

    expect(() => identity.verifyToken(wrongScope)).toThrow(/scope/i);
    expect(identity.resolveGuestId(wrongScope)).toBeNull();
  });

  it("rejects a token minted for a different deployment env", () => {
    const wrongEnv = jwt.sign(
      { scope: TONE_GATE_GUEST_SCOPE, env: `${EXPECTED_ENV}-other`, guestId: "guest-123" },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: 60 },
    );

    expect(() => identity.verifyToken(wrongEnv)).toThrow(/env/i);
    expect(identity.resolveGuestId(wrongEnv)).toBeNull();
  });

  it("rejects an access token", () => {
    const accessToken = jwtService.generateAccessToken("user-1");

    expect(() => identity.verifyToken(accessToken)).toThrow(/scope/i);
    expect(identity.resolveGuestId(accessToken)).toBeNull();
  });

  it("rejects an expired token", () => {
    const expired = jwt.sign(
      { scope: TONE_GATE_GUEST_SCOPE, env: EXPECTED_ENV, guestId: "guest-123" },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: -1 },
    );

    expect(() => identity.verifyToken(expired)).toThrow();
    expect(identity.resolveGuestId(expired)).toBeNull();
  });

  it("rejects a guest token without a guestId claim", () => {
    const missingGuestId = jwt.sign(
      { scope: TONE_GATE_GUEST_SCOPE, env: EXPECTED_ENV },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: 60 },
    );

    expect(() => identity.verifyToken(missingGuestId)).toThrow(/guestId/i);
  });

  it("resolveGuestId returns null for missing or garbage tokens without throwing", () => {
    expect(identity.resolveGuestId(undefined)).toBeNull();
    expect(identity.resolveGuestId("")).toBeNull();
    expect(identity.resolveGuestId("not.a.jwt")).toBeNull();
    expect(identity.resolveGuestId(identity.signToken("guest-abc"))).toBe("guest-abc");
  });

  it("createGuestId returns distinct uuids", () => {
    const first = identity.createGuestId();
    const second = identity.createGuestId();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});
