/**
 * @file apps/backend/src/nest/__tests__/rate-limit-identify.test.ts
 * @description The limiters run before the guards: a signed-in reader must still get the signed-in limit.
 */
import { describe, it, expect } from "vitest";
import type { Request, Response } from "express";
import { identifyForRateLimit } from "../rate-limit.config.js";
import { JwtService } from "../../shared/infrastructure/security/JwtService.js";

function identify(authorization?: string): string | undefined {
  const req = { headers: { authorization }, cookies: {} } as unknown as Request;
  identifyForRateLimit(req, {} as Response, () => undefined);
  return req.userId;
}

describe("identifyForRateLimit", () => {
  it("names the user of a valid token", () => {
    const token = new JwtService().generateAccessToken("user-1");
    expect(identify(`Bearer ${token}`)).toBe("user-1");
  });

  it("leaves a request with no token or a bad one as a guest", () => {
    expect(identify()).toBeUndefined();
    expect(identify("Bearer nonsense")).toBeUndefined();
  });
});
