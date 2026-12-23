/**
 * @file apps/backend/src/modules/telemetry/nest/__tests__/telemetry-kpi.controller.test.ts
 * @description Epic 47 / Story 47-9: HTTP tests for `GET /v1/admin/telemetry/kpis`. Covers the admin
 * guard (non-admin refused, admin allowed, missing token refused by the auth guard first), the report
 * shape in the `{ success, data }` envelope, and the `LOAD_ERROR` path, including `CrPsMissingRowError`
 * surfacing as a failed export rather than an unhandled error.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { KpiReport } from "@mandarin/shared-types";
import { TelemetryKpiNestController } from "../telemetry-kpi.controller.js";
import { KpiReportService } from "../../services/KpiReportService.js";
import { CrPsMissingRowError } from "../../services/crPsCompliance.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { AuthGuard } from "../../../../nest/guards/auth-guard.js";
import { AdminGuard } from "../../../../nest/guards/admin.guard.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const verifyAccessToken = vi.fn();
const loadReport = vi.fn();

const REPORT: KpiReport = {
  generatedAt: "2026-12-22T00:00:00.000Z",
  week2Retention: {
    definitionId: "KPI-WEEK2-REGISTERED-RETENTION",
    value: 0,
    numerator: 0,
    denominator: 0,
    cohortSize: 0,
    insufficient: true,
  },
  revealTapRate: {
    definitionId: "KPI-PIVOT-REVEAL-TAP-RATE",
    value: 0,
    numerator: 0,
    denominator: 0,
    cohortSize: 0,
    insufficient: true,
  },
  cleanHanziAdoption: {
    definitionId: "KPI-PIVOT-CLEAN-HANZI-ADOPTION",
    value: 0,
    numerator: 0,
    denominator: 0,
    cohortSize: 0,
    insufficient: true,
  },
  pivotChurnCohort: {
    definitionId: "KPI-PIVOT-CHURN-COHORT",
    value: 0,
    numerator: 0,
    denominator: 0,
    cohortSize: 0,
    insufficient: true,
  },
  switchAdoption: {
    definitionId: "KPI-SWITCH-ADOPTION",
    value: 0,
    numerator: 0,
    denominator: 0,
    cohortSize: 0,
    insufficient: true,
  },
  complianceRows: [],
};

describe("GET /v1/admin/telemetry/kpis (Epic 47 / Story 47-9)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TelemetryKpiNestController],
      providers: [
        { provide: KpiReportService, useValue: { loadReport } },
        { provide: JwtService, useValue: { verifyAccessToken } },
        AuthGuard,
        AdminGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new AppExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    verifyAccessToken.mockReset();
    loadReport.mockReset();
  });

  it("refuses a request with no token with 401 and never loads the report", async () => {
    const res = await request(app.getHttpServer()).get("/v1/admin/telemetry/kpis");
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("MISSING_TOKEN");
    expect(loadReport).not.toHaveBeenCalled();
  });

  it("refuses a non-admin token with 403 and never loads the report", async () => {
    verifyAccessToken.mockReturnValue({ userId: "learner-1", role: "LEARNER", isAdmin: false });
    const res = await request(app.getHttpServer())
      .get("/v1/admin/telemetry/kpis")
      .set("Authorization", "Bearer learner-token");
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
    expect(res.body.message).toBe("Failed to access admin resource: admin role required");
    expect(loadReport).not.toHaveBeenCalled();
  });

  it("refuses a token with no role claim with 403", async () => {
    verifyAccessToken.mockReturnValue({ userId: "legacy-1" });
    const res = await request(app.getHttpServer())
      .get("/v1/admin/telemetry/kpis")
      .set("Authorization", "Bearer legacy-token");
    expect(res.status).toBe(403);
    expect(loadReport).not.toHaveBeenCalled();
  });

  it("allows an admin token and returns the KpiReport in the success envelope", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN", isAdmin: true });
    loadReport.mockResolvedValue(REPORT);
    const res = await request(app.getHttpServer())
      .get("/v1/admin/telemetry/kpis")
      .set("Authorization", "Bearer admin-token");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: REPORT });
    expect(loadReport).toHaveBeenCalledTimes(1);
  });

  it("returns LOAD_ERROR with the fixed message when the report fails to load", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN", isAdmin: true });
    loadReport.mockRejectedValue(new Error("db down"));
    const res = await request(app.getHttpServer())
      .get("/v1/admin/telemetry/kpis")
      .set("Authorization", "Bearer admin-token");
    expect(res.status).toBe(500);
    expect(res.body.code).toBe("LOAD_ERROR");
    expect(res.body.message).toBe("Failed to load telemetry KPIs");
  });

  it("surfaces a missing CR/PS row as a LOAD_ERROR export failure, not an unhandled page error", async () => {
    verifyAccessToken.mockReturnValue({ userId: "admin-1", role: "ADMIN", isAdmin: true });
    loadReport.mockRejectedValue(new CrPsMissingRowError(["CR-01"]));
    const res = await request(app.getHttpServer())
      .get("/v1/admin/telemetry/kpis")
      .set("Authorization", "Bearer admin-token");
    expect(res.status).toBe(500);
    expect(res.body.code).toBe("LOAD_ERROR");
    expect(res.body.message).toBe("Failed to load telemetry KPIs");
  });
});
