/**
 * @file apps/backend/src/modules/ai/nest/__tests__/ai-cost-nest.controller.test.ts
 * @description Hermetic HTTP tests for `GET /api/v1/ai/cost` (Epic 34 / Story
 *   34-10): the `MetricsTokenGuard` auth matrix (`METRICS_TOKEN` unset → 404,
 *   missing/wrong bearer → 401 `METRICS_UNAUTHORIZED`, valid → 200) with the
 *   `AppExceptionFilter` envelope, the `days` query default/clamp, and the
 *   `AICostSnapshot` shape surfaced by `AICostService`.
 */
import "reflect-metadata";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";

import { AICostNestController } from "../ai-cost-nest.controller.js";
import { AICostService } from "../../services/ai-cost.service.js";
import {
  MetricsTokenGuard,
  METRICS_TOKEN_CONFIG,
} from "../../../../nest/guards/metrics-token.guard.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { requestIdMiddleware } from "../../../../shared/middleware/errorHandler.js";
import type { AICostSnapshot } from "../../types/ai-cost.js";

const SNAPSHOT: AICostSnapshot = {
  generatedAt: "2026-12-18T12:00:00.000Z",
  today: {
    guestSpendUsd: 1.5,
    breakerCapUsd: 10,
    breakerTrip: false,
    cacheOnlyUntil: null,
  },
  window: {
    days: 30,
    from: "2026-11-18T12:00:00.000Z",
    to: "2026-12-18T12:00:00.000Z",
  },
  bySurface: [
    {
      surface: "explain",
      calls: 4,
      inputTokens: 3800,
      outputTokens: 1850,
      costMicros: 1120,
      costUsd: 0.00112,
      fallbackRate: 0.25,
      schemaValidRate: 1,
      avgLatencyMs: 325,
    },
  ],
  totals: {
    calls: 4,
    inputTokens: 3800,
    outputTokens: 1850,
    costMicros: 1120,
    costUsd: 0.00112,
    fallbackRate: 0.25,
    schemaValidRate: 1,
    avgLatencyMs: 325,
  },
  alerts: [],
  outcomes: {
    sample: 9,
    schemaValidRate: 8 / 9,
    retrievalHitRate: 4 / 6,
    redirectShare: 1 / 7,
  },
};

const VALID_TOKEN = "operator-secret-token-0123456789";

describe("GET /api/v1/ai/cost — auth matrix + shape (Story 34-10)", () => {
  let app: INestApplication;
  let server: Server;
  let snapshotMock: ReturnType<typeof vi.fn>;
  const tokenConfig: { metricsToken: string | null } = { metricsToken: null };

  beforeEach(async () => {
    snapshotMock = vi.fn(async () => SNAPSHOT);
    const moduleRef = await Test.createTestingModule({
      controllers: [AICostNestController],
      providers: [
        { provide: AICostService, useValue: { snapshot: snapshotMock } },
        { provide: METRICS_TOKEN_CONFIG, useValue: tokenConfig },
        MetricsTokenGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(requestIdMiddleware);
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterEach(async () => {
    await app.close();
  });

  it("404 when METRICS_TOKEN is unset (surface stays dark)", async () => {
    tokenConfig.metricsToken = null;

    const res = await request(server).get("/v1/ai/cost");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      code: "NOT_FOUND",
      message: "Failed to get AI cost",
    });
    expect(snapshotMock).not.toHaveBeenCalled();
  });

  it("401 METRICS_UNAUTHORIZED when the bearer is missing or wrong", async () => {
    tokenConfig.metricsToken = VALID_TOKEN;

    const missing = await request(server).get("/v1/ai/cost");
    expect(missing.status).toBe(401);
    expect(missing.body).toMatchObject({ code: "METRICS_UNAUTHORIZED", message: "Unauthorized" });

    const wrong = await request(server)
      .get("/v1/ai/cost")
      .set("Authorization", "Bearer wrong-token");
    expect(wrong.status).toBe(401);
    expect(wrong.body).toMatchObject({ code: "METRICS_UNAUTHORIZED" });
    expect(snapshotMock).not.toHaveBeenCalled();
  });

  it("200 with the AICostSnapshot shape for the valid bearer (days default 30)", async () => {
    tokenConfig.metricsToken = VALID_TOKEN;

    const res = await request(server)
      .get("/v1/ai/cost")
      .set("Authorization", `Bearer ${VALID_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SNAPSHOT);
    expect(snapshotMock).toHaveBeenCalledWith({ days: 30 });
  });

  it("clamps days (0 → 1, 999 → 180, non-numeric → 30, explicit 7 → 7)", async () => {
    tokenConfig.metricsToken = VALID_TOKEN;
    const auth = { Authorization: `Bearer ${VALID_TOKEN}` };

    await request(server).get("/v1/ai/cost?days=0").set(auth);
    expect(snapshotMock).toHaveBeenLastCalledWith({ days: 1 });

    await request(server).get("/v1/ai/cost?days=999").set(auth);
    expect(snapshotMock).toHaveBeenLastCalledWith({ days: 180 });

    await request(server).get("/v1/ai/cost?days=abc").set(auth);
    expect(snapshotMock).toHaveBeenLastCalledWith({ days: 30 });

    await request(server).get("/v1/ai/cost?days=7").set(auth);
    expect(snapshotMock).toHaveBeenLastCalledWith({ days: 7 });
  });
});
