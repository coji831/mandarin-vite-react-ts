/**
 * @file apps/backend/src/nest/guards/__tests__/require-tone-gate.guard.test.ts
 * @description Unit tests for RequireToneGateGuard (Epic 29 / Story 29-4).
 *
 * Pins the server-side enforcement contract:
 *   - registered learner → `PhaseGate.toneGatePassed === true` (no client flag)
 *   - guest → valid server-signed `toneGateToken` cookie (signature + TTL)
 *   - tampered / expired / missing / unsigned → 403 `TONE_GATE_REQUIRED`
 *   - the error payload carries no score details.
 */
import { describe, it, expect, vi } from "vitest";
import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException } from "@nestjs/common";
import type { Request } from "express";
import jwt from "jsonwebtoken";
import { RequireToneGateGuard, TONE_GATE_REQUIRED_ERROR } from "../require-tone-gate.guard.js";
import type { ToneGatePassRepository } from "../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import {
  TONE_GATE_TOKEN_COOKIE,
  TONE_GATE_TOKEN_SCOPE,
  ToneGateTokenService,
} from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import { JwtService } from "../../../shared/infrastructure/security/JwtService.js";

const jwtService = new JwtService();
const tokenService = new ToneGateTokenService(jwtService);
const EXPECTED_ENV = process.env.APP_ENV ?? "production";

function createContext(req: Request): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}) as Response,
    }),
  } as unknown as ExecutionContext;
}

function mockRequest(
  overrides: {
    userId?: string;
    headers?: Record<string, string | undefined>;
    cookies?: Record<string, string>;
    body?: Record<string, unknown>;
    query?: Record<string, unknown>;
  } = {},
): Request {
  return {
    userId: overrides.userId,
    headers: { ...overrides.headers },
    cookies: { ...overrides.cookies },
    body: { ...overrides.body },
    query: { ...overrides.query },
  } as unknown as Request;
}

async function captureError(fn: () => boolean | Promise<boolean>): Promise<unknown> {
  try {
    const result = fn();
    if (result instanceof Promise) await result;
    return undefined;
  } catch (error) {
    return error;
  }
}

function expectDenied(error: unknown): void {
  expect(error).toBeInstanceOf(ForbiddenException);
  const e = error as ForbiddenException;
  expect(e.getStatus()).toBe(403);
  expect(e.getResponse()).toEqual(TONE_GATE_REQUIRED_ERROR);
  // No score or partial-result leakage in the payload.
  expect(Object.keys(e.getResponse() as object).sort()).toEqual(["code", "message"]);
}

describe("RequireToneGateGuard (Story 29-4)", () => {
  it("denies a registered learner without toneGatePassed with 403 TONE_GATE_REQUIRED", async () => {
    const passRepository = { isToneGatePassed: vi.fn().mockResolvedValue(false) };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );

    const error = await captureError(() =>
      guard.canActivate(createContext(mockRequest({ userId: "user-1" }))),
    );

    expectDenied(error);
    expect(passRepository.isToneGatePassed).toHaveBeenCalledWith("user-1");
  });

  it("allows a registered learner whose PhaseGate.toneGatePassed is true", async () => {
    const passRepository = { isToneGatePassed: vi.fn().mockResolvedValue(true) };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );

    await expect(guard.canActivate(createContext(mockRequest({ userId: "user-1" })))).resolves.toBe(
      true,
    );
  });

  it("allows a guest presenting a valid signed toneGateToken cookie (no DB read)", async () => {
    const passRepository = { isToneGatePassed: vi.fn() };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );
    const token = tokenService.signToken();

    await expect(
      guard.canActivate(
        createContext(mockRequest({ cookies: { [TONE_GATE_TOKEN_COOKIE]: token } })),
      ),
    ).resolves.toBe(true);
    expect(passRepository.isToneGatePassed).not.toHaveBeenCalled();
  });

  it("denies a guest with a tampered token", async () => {
    const passRepository = { isToneGatePassed: vi.fn() };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );
    const tampered = `${tokenService.signToken()}x`;

    const error = await captureError(() =>
      guard.canActivate(
        createContext(mockRequest({ cookies: { [TONE_GATE_TOKEN_COOKIE]: tampered } })),
      ),
    );

    expectDenied(error);
  });

  it("denies a guest with an expired token", async () => {
    const passRepository = { isToneGatePassed: vi.fn() };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );
    const expired = jwt.sign(
      { scope: TONE_GATE_TOKEN_SCOPE, env: EXPECTED_ENV },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: -1 },
    );

    const error = await captureError(() =>
      guard.canActivate(
        createContext(mockRequest({ cookies: { [TONE_GATE_TOKEN_COOKIE]: expired } })),
      ),
    );

    expectDenied(error);
  });

  it("denies a guest with no token", async () => {
    const passRepository = { isToneGatePassed: vi.fn() };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );

    const error = await captureError(() => guard.canActivate(createContext(mockRequest())));

    expectDenied(error);
  });

  it("never lets a client-supplied boolean, header, query or unsigned cookie grant the pass", async () => {
    const passRepository = { isToneGatePassed: vi.fn() };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );
    const req = mockRequest({
      body: { toneGatePassed: true, passed: true },
      query: { toneGatePassed: "true", passed: "true" },
      headers: {
        "x-tone-gate-passed": "true",
        authorization: "Bearer not-a-real-token",
      },
      cookies: { [TONE_GATE_TOKEN_COOKIE]: "true", toneGatePassed: "true" },
    });

    const error = await captureError(() => guard.canActivate(createContext(req)));

    expectDenied(error);
    expect(passRepository.isToneGatePassed).not.toHaveBeenCalled();
  });

  it("keeps the registered branch authoritative even when a guest token cookie is present", async () => {
    const passRepository = { isToneGatePassed: vi.fn().mockResolvedValue(false) };
    const guard = new RequireToneGateGuard(
      passRepository as unknown as ToneGatePassRepository,
      tokenService,
    );
    const req = mockRequest({
      userId: "user-1",
      cookies: { [TONE_GATE_TOKEN_COOKIE]: tokenService.signToken() },
    });

    const error = await captureError(() => guard.canActivate(createContext(req)));

    expectDenied(error);
    expect(passRepository.isToneGatePassed).toHaveBeenCalledWith("user-1");
  });
});
