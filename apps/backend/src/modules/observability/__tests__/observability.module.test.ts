/**
 * Wiring test for `ObservabilityModule` (Epic 33 / Stories 33-4, 33-5, 33-8):
 * the Nest module compiles standalone, provides the metrics + client-error
 * controllers, the `OBSERVABILITY_CONFIG` provider sourced from
 * `config.observability`, and `AlertService` resolved through the imported
 * `HealthModule` exports (`HealthService` + `GeminiHealthMonitor`), and is
 * mounted in the root `AppModule`.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Test } from "@nestjs/testing";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph
// (mirrors goal-router.module.test.ts): an empty REDIS_URL keeps the shared
// CacheFactory in no-op mode so compiling HealthModule makes no connection.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ObservabilityModule } = await import("../observability.module.js");
const { MetricsNestController } = await import("../nest/metrics-nest.controller.js");
const { ClientErrorsNestController } = await import("../nest/client-errors-nest.controller.js");
const { OBSERVABILITY_CONFIG } = await import("../observability.config.js");
const { AlertService } = await import("../services/alert.service.js");
const { config } = await import("../../../shared/config/index.js");

type ObservabilityConfig = import("../observability.config.js").ObservabilityConfig;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("ObservabilityModule wiring (Stories 33-4, 33-5, 33-8)", () => {
  it("compiles and wires the metrics + client-errors controllers, config provider and AlertService", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ObservabilityModule],
    }).compile();

    try {
      expect(moduleRef.get(MetricsNestController)).toBeInstanceOf(MetricsNestController);
      expect(moduleRef.get(ClientErrorsNestController)).toBeInstanceOf(ClientErrorsNestController);
      const settings = moduleRef.get<ObservabilityConfig>(OBSERVABILITY_CONFIG);
      expect(settings).toEqual({ metricsToken: config.observability.metricsToken });

      const alertService = moduleRef.get(AlertService);
      expect(alertService).toBeInstanceOf(AlertService);
      expect(alertService.getStatus()).toEqual({
        error_rate: {
          state: "ok",
          value: 0,
          threshold: config.observability.alertErrorRateThreshold,
        },
        redis_connectivity: { state: "ok" },
        gemini_failure: { state: "ok" },
        tts_failure: { state: "ok" },
      });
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

  it("pins the client-errors route to ROUTE_PATTERNS.clientErrors", () => {
    expect(ROUTE_PATTERNS.clientErrors).toBe("/v1/client-errors");
  });
});
