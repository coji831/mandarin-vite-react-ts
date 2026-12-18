/**
 * @file apps/backend/src/modules/ai/__tests__/guest-identity.test.ts
 * @description Unit tests for `resolveAIGuestKey` (Epic 34 / Story 34-5):
 *   `sha256(device + "|" + ip + "|" + fingerprint).slice(0, 16)`, missing
 *   parts `"na"`, header-array/first-value and lowercase-header handling.
 */
import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { resolveAIGuestKey } from "../guest/guest-identity.js";

function expectedKey(device: string, ip: string, fingerprint: string): string {
  return crypto
    .createHash("sha256")
    .update(`${device}|${ip}|${fingerprint}`)
    .digest("hex")
    .slice(0, 16);
}

describe("resolveAIGuestKey (Story 34-5)", () => {
  it("hashes device + ip + fingerprint and returns a 16-char hex slice", () => {
    const key = resolveAIGuestKey({
      ip: "203.0.113.7",
      headers: { "x-device-id": "device-1", "x-client-fingerprint": "fp-1" },
    });

    expect(key).toBe(expectedKey("device-1", "203.0.113.7", "fp-1"));
    expect(key).toMatch(/^[a-f0-9]{16}$/);
    expect(key).not.toContain("device-1");
  });

  it("is deterministic and accepts mixed-case header keys + arrays", () => {
    const a = resolveAIGuestKey({
      ip: "203.0.113.7",
      headers: { "X-Device-Id": "device-1", "X-Client-Fingerprint": ["fp-1", "fp-2"] },
    });
    const b = resolveAIGuestKey({
      ip: "203.0.113.7",
      headers: { "x-device-id": "device-1", "x-client-fingerprint": "fp-1" },
    });

    expect(a).toBe(b);
  });

  it("substitutes 'na' for every missing part", () => {
    expect(resolveAIGuestKey({ headers: {}, ip: "203.0.113.7" })).toBe(
      expectedKey("na", "203.0.113.7", "na"),
    );
    expect(resolveAIGuestKey({ headers: {}, socket: { remoteAddress: "198.51.100.9" } })).toBe(
      expectedKey("na", "198.51.100.9", "na"),
    );
    expect(resolveAIGuestKey({ headers: {} })).toBe(expectedKey("na", "na", "na"));
    expect(resolveAIGuestKey({ headers: { "x-device-id": "   " }, ip: "203.0.113.7" })).toBe(
      expectedKey("na", "203.0.113.7", "na"),
    );
  });
});
