/**
 * @file apps/backend/src/modules/progression/nest/__tests__/pivot-status-release-flag-gate.test.ts
 * @description Epic 48 / Story 48-4 (hermetic): `GET /v1/progression/pivot-status` is gated by
 *   `month4_pivot_enabled`. The controller runs in a Nest testing module with the real
 *   `OptionalAuthGuard` and `ReleaseFlagGuard`; the flag store is a stub `ReleaseFlagEvaluator`, so
 *   no database is queried. The DB-backed proof is `tests/integration/release-flag-gated-surfaces.test.ts`.
 *   Covers: ON serves a signed-in learner, OFF refuses before the handler runs, and a guest reaches
 *   the status branch when the evaluator says ON (the evaluator owns the guest follow policy).
 */
import "reflect-metadata";
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() })),
}));

import { ProgressionNestController } from "../progression-nest.controller.js";
import { ProgressionService } from "../../services/ProgressionService.js";
import { ReviewService } from "../../../review/services/ReviewService.js";
import { PivotStatusService } from "../../../pivot/index.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { ReleaseFlagEvaluator, RELEASE_FLAG_OFF_ERROR } from "../../../release-flags/index.js";

const LEARNER_ID = "learner-pivot-gate-1";
const LEARNER_TOKEN = "learner-token";

const EMPTY_STATUS = {
  pivoted: false,
  track: null,
  masteredSpoken: 0,
};

const getStatus = vi.fn(async () => EMPTY_STATUS);
const isEnabled = vi.fn(async () => true);

describe("GET /v1/progression/pivot-status is gated by month4_pivot_enabled (Epic 48 / Story 48-4, hermetic)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProgressionNestController],
      providers: [
        { provide: ProgressionService, useValue: {} },
        { provide: ReviewService, useValue: {} },
        { provide: PivotStatusService, useValue: { getStatus } },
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

  it("serves a signed-in learner when month4_pivot_enabled is ON, evaluated for that user", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/progression/pivot-status")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(EMPTY_STATUS);
    expect(isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", { userId: LEARNER_ID });
    expect(getStatus).toHaveBeenCalledWith(LEARNER_ID);
  });

  it("refuses a signed-in learner with 404 before the handler runs when month4_pivot_enabled is OFF", async () => {
    isEnabled.mockResolvedValue(false);

    const res = await request(app.getHttpServer())
      .get("/v1/progression/pivot-status")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      code: RELEASE_FLAG_OFF_ERROR.code,
      message: RELEASE_FLAG_OFF_ERROR.message,
    });
    expect(getStatus).not.toHaveBeenCalled();
  });

  it("evaluates a guest with a null userId and serves the status when the evaluator says ON", async () => {
    const res = await request(app.getHttpServer()).get("/v1/progression/pivot-status");

    expect(res.status).toBe(200);
    expect(isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", { userId: null });
    expect(getStatus).toHaveBeenCalledWith(undefined);
  });

  it("refuses a guest with 404 when the evaluator says OFF", async () => {
    isEnabled.mockResolvedValue(false);

    const res = await request(app.getHttpServer()).get("/v1/progression/pivot-status");

    expect(res.status).toBe(404);
    expect(getStatus).not.toHaveBeenCalled();
  });
});
