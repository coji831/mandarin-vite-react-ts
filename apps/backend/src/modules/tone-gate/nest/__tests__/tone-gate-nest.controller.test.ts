/**
 * @file apps/backend/src/modules/tone-gate/nest/__tests__/tone-gate-nest.controller.test.ts
 * @description Unit + hermetic HTTP tests for ToneGateNestController (Epic 29 /
 *   Story 29.1) — the public `GET /v1/tone-gate/drills` route.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { InternalServerErrorException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { ToneGateNestController } from "../tone-gate-nest.controller.js";
import { ToneGateService } from "../../services/ToneGateService.js";
import type { ToneGateDrillDto } from "../../types/index.js";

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
  let service: { getDrills: ReturnType<typeof vi.fn> };
  let controller: ToneGateNestController;

  beforeEach(() => {
    service = { getDrills: vi.fn() };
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
});
