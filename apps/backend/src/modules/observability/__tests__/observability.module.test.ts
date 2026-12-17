/**
 * Wiring test for `ObservabilityModule` (Epic 33 / Story 33-4):
 * the Nest module compiles standalone, provides the metrics controller and
 * the `OBSERVABILITY_CONFIG` provider sourced from `config.observability`,
 * and is mounted in the root `AppModule`.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Test } from "@nestjs/testing";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { ObservabilityModule } from "../observability.module.js";
import { MetricsNestController } from "../nest/metrics-nest.controller.js";
import { OBSERVABILITY_CONFIG, type ObservabilityConfig } from "../observability.config.js";
import { config } from "../../../shared/config/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("ObservabilityModule wiring (Story 33-4)", () => {
  it("compiles and wires the metrics controller + config provider", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ObservabilityModule],
    }).compile();

    try {
      expect(moduleRef.get(MetricsNestController)).toBeInstanceOf(MetricsNestController);
      const settings = moduleRef.get<ObservabilityConfig>(OBSERVABILITY_CONFIG);
      expect(settings).toEqual({ metricsToken: config.observability.metricsToken });
    } finally {
      await moduleRef.close();
    }
  });

  it("is imported and listed in AppModule.imports", () => {
    const appModulePath = path.resolve(__dirname, "../../../nest/app.module.ts");
    const source = fs.readFileSync(appModulePath, "utf-8");

    expect(source).toContain(
      'import { ObservabilityModule } from "../modules/observability/observability.module.js";',
    );
    expect(source).toMatch(/imports:\s*\[[\s\S]*\bObservabilityModule,/);
  });

  it("pins the metrics route to ROUTE_PATTERNS.metrics", () => {
    expect(ROUTE_PATTERNS.metrics).toBe("/v1/metrics");
  });
});
