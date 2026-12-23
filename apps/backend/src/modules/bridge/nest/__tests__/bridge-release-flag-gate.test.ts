/**
 * @file apps/backend/src/modules/bridge/nest/__tests__/bridge-release-flag-gate.test.ts
 * @description Epic 48 / Story 48-4 (hermetic): every bridge route is gated by `bridge_enabled`.
 *   The controller runs in a Nest testing module with the real `OptionalAuthGuard` and
 *   `ReleaseFlagGuard`; the flag store is a stub `ReleaseFlagEvaluator`, so no database is queried.
 *   The DB-backed proof (the real store, guest follow policy) is
 *   `tests/integration/release-flag-gated-surfaces.test.ts`.
 *   Covers: ON serves a signed-in learner, OFF refuses before the handler runs, and a guest reaches
 *   the guest branch when the evaluator says ON (the evaluator, not the guard, owns the guest policy).
 */
import "reflect-metadata";
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() })),
}));

import { BridgeNestController } from "../bridge-nest.controller.js";
import { BridgeConfirmService } from "../../services/BridgeConfirmService.js";
import { BridgeItemCompleteService } from "../../services/BridgeItemCompleteService.js";
import { BridgeCarryoverService } from "../../services/BridgeCarryoverService.js";
import { BridgeQueueService } from "../../services/BridgeQueueService.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { ReleaseFlagEvaluator, RELEASE_FLAG_OFF_ERROR } from "../../../release-flags/index.js";

const LEARNER_ID = "learner-bridge-gate-1";
const LEARNER_TOKEN = "learner-token";

const carryoverRead = vi.fn(async () => ({
  carriedAudioCount: 0,
  carriedRecognitionCount: 0,
  residualByTier: {},
}));
const queueRead = vi.fn(async () => ({ items: [], dailyBridgeCap: 3 }));
const isEnabled = vi.fn(async () => true);

describe("bridge routes are gated by bridge_enabled (Epic 48 / Story 48-4, hermetic)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [BridgeNestController],
      providers: [
        { provide: BridgeConfirmService, useValue: { confirm: vi.fn() } },
        { provide: BridgeItemCompleteService, useValue: { complete: vi.fn() } },
        { provide: BridgeCarryoverService, useValue: { read: carryoverRead } },
        { provide: BridgeQueueService, useValue: { read: queueRead } },
        { provide: ReleaseFlagEvaluator, useValue: { isEnabled } },
        {
          provide: JwtService,
          useValue: {
            verifyAccessToken: (token: string) => {
              if (token !== LEARNER_TOKEN) throw new Error("Invalid access token");
              return { userId: LEARNER_ID, role: "LEARNER" };
            },
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    isEnabled.mockResolvedValue(true);
  });

  it("serves a signed-in learner when bridge_enabled is ON, evaluated for that user", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/bridge/carryover")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(200);
    expect(isEnabled).toHaveBeenCalledWith("bridge_enabled", { userId: LEARNER_ID });
    expect(carryoverRead).toHaveBeenCalledWith(LEARNER_ID);
  });

  it("refuses a signed-in learner with 404 before the handler runs when bridge_enabled is OFF", async () => {
    isEnabled.mockResolvedValue(false);

    const res = await request(app.getHttpServer())
      .get("/v1/bridge/queue")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      code: RELEASE_FLAG_OFF_ERROR.code,
      message: RELEASE_FLAG_OFF_ERROR.message,
    });
    expect(queueRead).not.toHaveBeenCalled();
  });

  it("evaluates a guest with a null userId and serves the guest branch when the evaluator says ON", async () => {
    const res = await request(app.getHttpServer()).get("/v1/bridge/queue");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ queue: null });
    expect(isEnabled).toHaveBeenCalledWith("bridge_enabled", { userId: null });
    expect(queueRead).not.toHaveBeenCalled();
  });

  it("refuses a guest with 404 when the evaluator says OFF", async () => {
    isEnabled.mockResolvedValue(false);

    const res = await request(app.getHttpServer()).get("/v1/bridge/carryover");

    expect(res.status).toBe(404);
    expect(carryoverRead).not.toHaveBeenCalled();
  });
});
