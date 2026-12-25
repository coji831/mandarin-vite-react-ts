/**
 * @file apps/backend/src/nest/guards/__tests__/require-tone-gate.http.test.ts
 * @description Hermetic HTTP contract test for RequireToneGateGuard
 *   (Epic 29 / Story 29-4): the 403 `TONE_GATE_REQUIRED` envelope, the
 *   registered/guest pass branches, tampered/expired/unsigned rejection and
 *   the narrow-lock route matrix.
 *
 * Narrow-lock route matrix (BM-3): the guard applies to track-specific
 * study-queue routes ONLY. The queue half closes when Epics 35/38 mount the
 * guard on their queue routes; the open half (browse/read/freeform/retry) is
 * asserted here with an unguarded route that stays 200 for an unpassed guest.
 * No DB: `ToneGatePassRepository` is a mock and `JwtService` is real.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { Server } from "node:http";
import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import type { Request } from "express";
import jwt from "jsonwebtoken";
import { OptionalAuthGuard } from "../optional-auth.guard.js";
import { RequireToneGateGuard, TONE_GATE_REQUIRED_ERROR } from "../require-tone-gate.guard.js";
import { AppExceptionFilter } from "../../exception.filter.js";
import { ToneGatePassRepository } from "../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import {
  TONE_GATE_TOKEN_COOKIE,
  TONE_GATE_TOKEN_SCOPE,
  ToneGateTokenService,
} from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import { JwtService } from "../../../shared/infrastructure/security/JwtService.js";

const jwtService = new JwtService();
const tokenService = new ToneGateTokenService(jwtService);
const EXPECTED_ENV = process.env.APP_ENV ?? "production";
const passRepository = {
  isToneGatePassed: vi.fn(),
};

@Controller("v1/_tone-gate-probe")
class ToneGateProbeController {
  /** Simulates a track-specific study-queue route (Epics 35/38 will adopt this). */
  @Get("locked")
  @UseGuards(OptionalAuthGuard, RequireToneGateGuard)
  locked(@Req() req: Request) {
    return { allowed: true, userId: req.userId ?? null };
  }

  /** Simulates an open route (browse/read/freeform/retry) — never gated. */
  @Get("open")
  open() {
    return { open: true };
  }
}

describe("RequireToneGateGuard — HTTP contract (Story 29-4, hermetic)", () => {
  let nestApp: INestApplication;
  let nestServer: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ToneGateProbeController],
      providers: [
        { provide: ToneGatePassRepository, useValue: passRepository },
        { provide: ToneGateTokenService, useValue: tokenService },
        { provide: JwtService, useValue: jwtService },
        OptionalAuthGuard,
        RequireToneGateGuard,
      ],
    }).compile();

    nestApp = moduleRef.createNestApplication();
    nestApp.useGlobalFilters(new AppExceptionFilter());
    nestApp.use(cookieParser());
    await nestApp.init();
    nestServer = nestApp.getHttpServer() as Server;
  });

  afterAll(async () => {
    await nestApp.close();
  });

  function expectToneGateRequired(res: request.Response): void {
    expect(res.status).toBe(403);
    expect(res.body).toEqual(
      expect.objectContaining({
        code: TONE_GATE_REQUIRED_ERROR.code,
        message: TONE_GATE_REQUIRED_ERROR.message,
      }),
    );
    expect(Object.keys(res.body).sort()).toEqual(["code", "message", "requestId"]);
  }

  it("registered without toneGatePassed → 403 TONE_GATE_REQUIRED", async () => {
    passRepository.isToneGatePassed.mockResolvedValue(false);
    const accessToken = jwtService.generateAccessToken("user-1");

    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .set("Authorization", `Bearer ${accessToken}`);

    expectToneGateRequired(res);
    expect(passRepository.isToneGatePassed).toHaveBeenCalledWith("user-1");
  });

  it("registered with toneGatePassed → allowed", async () => {
    passRepository.isToneGatePassed.mockResolvedValue(true);
    const accessToken = jwtService.generateAccessToken("user-2");

    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ allowed: true, userId: "user-2" });
  });

  it("guest with a valid signed toneGateToken cookie → allowed (no DB read)", async () => {
    passRepository.isToneGatePassed.mockClear();

    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=${tokenService.signToken()}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ allowed: true, userId: null });
    expect(passRepository.isToneGatePassed).not.toHaveBeenCalled();
  });

  it("guest with a tampered token → 403", async () => {
    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=${tokenService.signToken()}x`);

    expectToneGateRequired(res);
  });

  it("guest with an expired token → 403", async () => {
    const expired = jwt.sign(
      { scope: TONE_GATE_TOKEN_SCOPE, env: EXPECTED_ENV },
      jwtService.JWT_ACCESS_SECRET,
      { expiresIn: -1 },
    );

    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=${expired}`);

    expectToneGateRequired(res);
  });

  it("client-supplied boolean/header/query never grants the pass (403)", async () => {
    const res = await request(nestServer)
      .get("/v1/_tone-gate-probe/locked")
      .query({ toneGatePassed: "true", passed: "true" })
      .set("x-tone-gate-passed", "true")
      .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=true; toneGatePassed=true`);

    expectToneGateRequired(res);
  });

  it("open route stays 200 for an unpassed guest (narrow-lock open half)", async () => {
    const res = await request(nestServer).get("/v1/_tone-gate-probe/open");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ open: true });
  });
});
