/**
 * @file features/telemetry/services/telemetryKpiService.ts
 * @description Telemetry KPI API service (Epic 47 / Story 47-10). The only file in the feature that calls
 * `apiClient`. The route comes from `ROUTE_PATTERNS.adminTelemetryKpis` (`GET /v1/admin/telemetry/kpis`); the
 * backend enforces the admin guard and returns the `KpiReport` in the `{ success, data }` envelope.
 */
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { KpiReport } from "@mandarin/shared-types";
import { apiClient } from "shared/api";

interface Envelope<T> {
  success: true;
  data: T;
}

/** `GET /v1/admin/telemetry/kpis` — the KPI report for the admin reports page. */
export async function fetchTelemetryKpis(): Promise<KpiReport> {
  const response = await apiClient.get<Envelope<KpiReport>>(ROUTE_PATTERNS.adminTelemetryKpis);
  return response.data.data;
}
