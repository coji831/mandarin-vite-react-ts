// @vitest-environment node
/**
 * telemetryKpiService.test.ts — Epic 47 / Story 47-10. The service calls the admin KPI route and unwraps the
 * `{ success, data }` envelope to the KpiReport.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { FULL_REPORT } from "../../__fixtures__/telemetryFixtures";
import { fetchTelemetryKpis } from "../telemetryKpiService";

const get = vi.fn();
vi.mock("shared/api", () => ({
  apiClient: { get: (...a: unknown[]) => get(...a) },
}));

beforeEach(() => {
  get.mockReset();
});

describe("telemetryKpiService", () => {
  it("fetchTelemetryKpis gets the admin KPI route and unwraps the envelope to the report", async () => {
    get.mockResolvedValue({ data: { success: true, data: FULL_REPORT } });
    const report = await fetchTelemetryKpis();
    expect(get).toHaveBeenCalledWith(ROUTE_PATTERNS.adminTelemetryKpis);
    expect(report).toEqual(FULL_REPORT);
  });

  it("fetchTelemetryKpis rejects when the request fails, so the hook can show the error state", async () => {
    get.mockRejectedValue(new Error("LOAD_ERROR"));
    await expect(fetchTelemetryKpis()).rejects.toThrow("LOAD_ERROR");
  });
});
