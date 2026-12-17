/**
 * Route constants — Epic 33 observability surfaces (Story 33-1).
 * The four new routes are declared here first (seam contract); `health`
 * stays the legacy alias (OI-10) and must never be removed or repointed.
 */
import { describe, expect, it } from "vitest";
import { ROUTE_PATTERNS } from "../index.js";

describe("ROUTE_PATTERNS — Epic 33 observability routes (Story 33-1)", () => {
  it("declares live, ready, metrics and clientErrors without the /api prefix", () => {
    expect(ROUTE_PATTERNS.live).toBe("/v1/live");
    expect(ROUTE_PATTERNS.ready).toBe("/v1/ready");
    expect(ROUTE_PATTERNS.metrics).toBe("/v1/metrics");
    expect(ROUTE_PATTERNS.clientErrors).toBe("/v1/client-errors");
  });

  it("keeps the legacy health alias unchanged (OI-10)", () => {
    expect(ROUTE_PATTERNS.health).toBe("/v1/health");
  });
});
