/**
 * Route constants — Epic 33 observability surfaces (Story 33-1) and Epic 35
 * loop routes (Story 35-1). The new routes are declared here first (seam
 * contract); `health` stays the legacy alias (OI-10) and must never be removed
 * or repointed.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTE_PATTERNS } from "../index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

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

describe("ROUTE_PATTERNS — Epic 35 loop routes (Story 35-1)", () => {
  it("declares studyQueue and goalRouterPreview without the /api prefix", () => {
    expect(ROUTE_PATTERNS.studyQueue).toBe("/v1/study/queue");
    expect(ROUTE_PATTERNS.goalRouterPreview).toBe("/v1/goal-router/preview");
  });

  it("index.d.ts declares both loop route keys (declaration parity)", () => {
    const routeStart = DTS_SOURCE.indexOf("export declare const ROUTE_PATTERNS");
    const routeBlock = DTS_SOURCE.slice(routeStart, DTS_SOURCE.indexOf("};", routeStart));
    expect(routeBlock).toContain("readonly studyQueue: string;");
    expect(routeBlock).toContain("readonly goalRouterPreview: string;");
  });
});
