/**
 * @file apps/backend/src/modules/progression/nest/__tests__/pivot-status-release-flag-gate.test.ts
 * @description Epic 48 / Story 48-4 (hermetic): the `GET /v1/progression/pivot-status` HTTP contract.
 *   The controller runs in a Nest testing module with the real `OptionalAuthGuard`; the pivot status
 *   service is a stub. The flag policy (`month4_pivot_enabled`, the guest follow rule, the choice of
 *   userId) lives in `PivotStatusService.getStatusForRequest` and is pinned by
 *   `modules/pivot/services/__tests__/pivotStatus.test.ts`. The DB-backed proof is
 *   `tests/integration/release-flag-gated-surfaces.test.ts`.
 *   Covers the controller's part: the signed-in userId (or undefined for a guest) reaches the service,
 *   and the service's body is returned as a 200. Flag-off is an expected state, not an error (Epic 48
 *   contract change from 404), so the empty pre-pivot body is a 200 here too.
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
import { ReleaseFlagEvaluator } from "../../../release-flags/index.js";

const LEARNER_ID = "learner-pivot-gate-1";
const LEARNER_TOKEN = "learner-token";

const SIGNED_IN_STATUS = {
  pivoted: false,
  track: "fast_casual",
  masteredSpoken: 7,
};

/** The pre-pivot body the service returns when the flag is off or for a guest. */
const PRE_PIVOT_EMPTY = {
  pivoted: false,
  eligible: false,
  acknowledged: false,
  track: null,
  masteredSpoken: 0,
  threshold: 300,
  readiness: { dependencyRatio: null, homophoneClusters: 0 },
};

const getStatusForRequest = vi.fn(async (userId?: string) =>
  userId ? SIGNED_IN_STATUS : PRE_PIVOT_EMPTY,
);

describe("GET /v1/progression/pivot-status passes the request's userId to the pivot status service (Epic 48 / Story 48-4, hermetic)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProgressionNestController],
      providers: [
        { provide: ProgressionService, useValue: {} },
        { provide: ReviewService, useValue: {} },
        { provide: PivotStatusService, useValue: { getStatusForRequest } },
        // The acknowledge route's ReleaseFlagGuard needs the evaluator; the status route does not use it.
        { provide: ReleaseFlagEvaluator, useValue: { isEnabled: vi.fn(async () => true) } },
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
  });

  it("serves a signed-in learner the status the service returns for that learner", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/progression/pivot-status")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(SIGNED_IN_STATUS);
    expect(getStatusForRequest).toHaveBeenCalledWith(LEARNER_ID);
  });

  it("answers 200 with the empty pre-pivot body the service returns for a signed-in learner when the flag is off (contract change: was 404)", async () => {
    getStatusForRequest.mockResolvedValueOnce(PRE_PIVOT_EMPTY);

    const res = await request(app.getHttpServer())
      .get("/v1/progression/pivot-status")
      .set("Authorization", `Bearer ${LEARNER_TOKEN}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(PRE_PIVOT_EMPTY);
    expect(getStatusForRequest).toHaveBeenCalledWith(LEARNER_ID);
  });

  it("passes an undefined userId for a guest and serves the service's guest status", async () => {
    const res = await request(app.getHttpServer()).get("/v1/progression/pivot-status");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(PRE_PIVOT_EMPTY);
    expect(getStatusForRequest).toHaveBeenCalledWith(undefined);
  });
});
