/**
 * @file apps/backend/src/modules/tone-gate/nest/__tests__/tone-gate-nest.controller.test.ts
 * @description Unit + hermetic HTTP tests for ToneGateNestController (Epic 29 /
 *   Stories 29.1 + 29.4) — the public `GET /v1/tone-gate/drills` route and
 *   the `GET /v1/tone-gate/status` route (registered/guest branches).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import cookieParser from "cookie-parser";
import { ToneGateNestController } from "../tone-gate-nest.controller.js";
import { ToneGateService } from "../../services/ToneGateService.js";
import type { ToneGateDrillDto } from "../../types/index.js";
import { TONE_GATE_TOKEN_COOKIE } from "../../../../shared/infrastructure/security/ToneGateTokenService.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

function makeReq(overrides: Record<string, unknown> = {}): Request {
  return {
    userId: undefined,
    cookies: {},
    body: {},
    query: {},
    headers: {},
    ...overrides,
  } as unknown as Request;
}

function drills(): ToneGateDrillDto[] {
  return Array.from({ length: 20 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return {
      id: `gate-${n}`,
      chinese: "妈麻",
      firstPinyin: "mā",
      secondPinyin: "má",
      firstTone: 1,
      secondTone: 2,
      tonePattern: "1+2",
      audioRef: `audio/tone-gate/gate-${n}.mp3`,
    };
  });
}

describe("ToneGateNestController", () => {
  let service: {
    getDrills: ReturnType<typeof vi.fn>;
    getStatusForRegisteredUser: ReturnType<typeof vi.fn>;
    getStatusForGuestToken: ReturnType<typeof vi.fn>;
  };
  let controller: ToneGateNestController;

  beforeEach(() => {
    service = {
      getDrills: vi.fn(),
      getStatusForRegisteredUser: vi.fn(),
      getStatusForGuestToken: vi.fn(),
    };
    controller = new ToneGateNestController(service as unknown as ToneGateService);
  });

  it("returns the 20 drills from the service", async () => {
    const rows = drills();
    service.getDrills.mockResolvedValue(rows);

    await expect(controller.getDrills()).resolves.toEqual(rows);
    expect(service.getDrills).toHaveBeenCalledOnce();
  });

  it("maps a service failure to the LOAD_ERROR envelope contract", async () => {
    service.getDrills.mockRejectedValue(new Error("db down"));

    const error = await controller.getDrills().then(
      () => {
        throw new Error("expected rejection");
      },
      (err: unknown) => err,
    );

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect((error as InternalServerErrorException).getStatus()).toBe(500);
    expect((error as InternalServerErrorException).getResponse()).toEqual({
      code: "LOAD_ERROR",
      message: "Failed to load tone gate drills",
    });
  });

  it("serves GET /v1/tone-gate/drills with 20 drills (hermetic)", async () => {
    const rows = drills();
    const moduleRef = await Test.createTestingModule({
      controllers: [ToneGateNestController],
      providers: [
        { provide: ToneGateService, useValue: { getDrills: vi.fn().mockResolvedValue(rows) } },
        // OptionalAuthGuard on the sibling status route injects JwtService.
        { provide: JwtService, useValue: { verifyAccessToken: vi.fn() } },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    try {
      const res = await request(app.getHttpServer()).get("/v1/tone-gate/drills");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(20);
      expect(res.body[0].id).toBe("gate-01");
      expect(res.body[19].id).toBe("gate-20");
    } finally {
      await app.close();
    }
  });

  describe("status (Story 29.4)", () => {
    it("registered caller → delegates to the server-side PhaseGate status", async () => {
      service.getStatusForRegisteredUser.mockResolvedValue({ passed: true });
      const req = makeReq({
        userId: "user-1",
        cookies: { [TONE_GATE_TOKEN_COOKIE]: "guest-token" },
      });

      const result = await controller.getStatus(req);

      expect(result).toEqual({ passed: true });
      expect(service.getStatusForRegisteredUser).toHaveBeenCalledWith("user-1");
      expect(service.getStatusForGuestToken).not.toHaveBeenCalled();
    });

    it("guest caller → verifies the signed cookie token and returns { passed }", async () => {
      service.getStatusForGuestToken.mockReturnValue({ passed: true });
      const req = makeReq({ cookies: { [TONE_GATE_TOKEN_COOKIE]: "signed-token" } });

      await expect(controller.getStatus(req)).resolves.toEqual({ passed: true });
      expect(service.getStatusForGuestToken).toHaveBeenCalledWith("signed-token");
      expect(service.getStatusForRegisteredUser).not.toHaveBeenCalled();
    });

    it("guest caller with no cookie → passes undefined (never reads a client boolean)", async () => {
      service.getStatusForGuestToken.mockReturnValue({ passed: false });
      const req = makeReq({
        body: { toneGatePassed: true, passed: true },
        query: { toneGatePassed: "true" },
        headers: { "x-tone-gate-passed": "true" },
      });

      await expect(controller.getStatus(req)).resolves.toEqual({ passed: false });
      expect(service.getStatusForGuestToken).toHaveBeenCalledWith(undefined);
      expect(service.getStatusForRegisteredUser).not.toHaveBeenCalled();
    });

    it("maps a service failure to the LOAD_ERROR envelope contract", async () => {
      service.getStatusForRegisteredUser.mockRejectedValue(new Error("db down"));
      const req = makeReq({ userId: "user-1" });

      const error = await controller.getStatus(req).then(
        () => {
          throw new Error("expected rejection");
        },
        (err: unknown) => err,
      );

      expect(error).toBeInstanceOf(InternalServerErrorException);
      expect((error as InternalServerErrorException).getStatus()).toBe(500);
      expect((error as InternalServerErrorException).getResponse()).toEqual({
        code: "LOAD_ERROR",
        message: "Failed to load tone gate status",
      });
    });
  });

  describe("GET /v1/tone-gate/status HTTP branches (hermetic)", () => {
    async function boot(options: {
      userId?: string;
      registeredResult?: { passed: boolean };
      guestResult?: { passed: boolean };
    }) {
      const verifyAccessToken = options.userId
        ? vi.fn().mockReturnValue({ userId: options.userId })
        : vi.fn(() => {
            throw new Error("no token");
          });
      const moduleRef = await Test.createTestingModule({
        controllers: [ToneGateNestController],
        providers: [
          {
            provide: ToneGateService,
            useValue: {
              getDrills: vi.fn().mockResolvedValue([]),
              getStatusForRegisteredUser: vi
                .fn()
                .mockResolvedValue(options.registeredResult ?? { passed: false }),
              getStatusForGuestToken: vi
                .fn()
                .mockReturnValue(options.guestResult ?? { passed: false }),
            },
          },
          { provide: JwtService, useValue: { verifyAccessToken } },
        ],
      }).compile();
      const app = moduleRef.createNestApplication();
      app.use(cookieParser());
      await app.init();
      return { app };
    }

    it("registered branch reads the server-side status (200 { passed: true })", async () => {
      const { app } = await boot({ userId: "user-1", registeredResult: { passed: true } });
      try {
        const res = await request(app.getHttpServer())
          .get("/v1/tone-gate/status")
          .set("Authorization", "Bearer valid-access-token");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ passed: true });
      } finally {
        await app.close();
      }
    });

    it("guest branch verifies the cookie token (200 { passed })", async () => {
      const { app } = await boot({ guestResult: { passed: true } });
      try {
        const res = await request(app.getHttpServer())
          .get("/v1/tone-gate/status")
          .set("Cookie", `${TONE_GATE_TOKEN_COOKIE}=signed-guest-token`);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ passed: true });
      } finally {
        await app.close();
      }
    });

    it("guest without a valid token gets { passed: false } and no client boolean grants it", async () => {
      const { app } = await boot({ guestResult: { passed: false } });
      try {
        const res = await request(app.getHttpServer())
          .get("/v1/tone-gate/status")
          .query({ toneGatePassed: "true", passed: "true" })
          .set("x-tone-gate-passed", "true");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ passed: false });
      } finally {
        await app.close();
      }
    });
  });
});
