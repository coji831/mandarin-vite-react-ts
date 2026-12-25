/**
 * @file apps/backend/src/modules/ai/__tests__/ai.module.test.ts
 * @description Nest DI wiring test for `AiModule` (Epic 34 / Story 34-2):
 *   the module compiles on its own, resolves `FeatureFlagStore` through the
 *   repository provider, declares the AI cost controller (Story 34-10) and is
 *   imported by the root `AppModule` (consumers import `AiModule` themselves).
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { AiModule } = await import("../nest/ai.module.js");
const { FeatureFlagStore, DbFeatureFlagStore } = await import("../services/feature-flag.store.js");
const { AIFeatureFlagRepository } = await import("../repositories/ai-feature-flag.repository.js");
const { AICallLogRepository } = await import("../repositories/ai-call-log.repository.js");
const { QuotaCounterStore, InMemoryQuotaCounterStore } =
  await import("../services/quota-counter.store.js");
const { AICallLogWriter } = await import("../services/ai-call-log-writer.service.js");
const { AiBreakerService } = await import("../services/ai-breaker.service.js");
const { RagMetricsService } = await import("../services/rag-metrics.service.js");
const { AICostAlertService } = await import("../services/ai-cost-alert.service.js");
const { AICostService } = await import("../services/ai-cost.service.js");
const { AICostNestController } = await import("../nest/ai-cost-nest.controller.js");
const { AICallRetentionService } = await import("../services/ai-call-retention.service.js");
const { AI_GATEWAY, AI_QUOTA } = await import("../gateway/ai-gateway.types.js");
const { AIGateway } = await import("../gateway/ai-gateway.js");
const { QuotaService } = await import("../services/quota.service.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_MODULE_PATH = path.resolve(__dirname, "../../../nest/app.module.ts");

describe("AiModule DI wiring (Story 34-2)", () => {
  it("resolves FeatureFlagStore and its repository through the module", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AiModule],
    }).compile();

    try {
      const store = moduleRef.get(FeatureFlagStore);
      expect(store).toBeInstanceOf(DbFeatureFlagStore);
      expect(typeof store.get).toBe("function");
      expect(typeof store.set).toBe("function");
      expect(typeof store.snapshot).toBe("function");
      expect(moduleRef.get(AIFeatureFlagRepository)).toBeInstanceOf(AIFeatureFlagRepository);
      expect(moduleRef.get(AICallLogRepository)).toBeInstanceOf(AICallLogRepository);
      expect(moduleRef.get(QuotaCounterStore)).toBeInstanceOf(InMemoryQuotaCounterStore);
      expect(moduleRef.get(AiBreakerService)).toBeInstanceOf(AiBreakerService);
      expect(moduleRef.get(AICallLogWriter)).toBeInstanceOf(AICallLogWriter);
      expect(moduleRef.get(AI_GATEWAY)).toBeInstanceOf(AIGateway);
      expect(moduleRef.get(QuotaService)).toBeInstanceOf(QuotaService);
      expect(moduleRef.get(AI_QUOTA)).toBe(moduleRef.get(QuotaService));
      expect(moduleRef.get(RagMetricsService)).toBeInstanceOf(RagMetricsService);
      expect(moduleRef.get(AICostAlertService)).toBeInstanceOf(AICostAlertService);
      expect(moduleRef.get(AICostService)).toBeInstanceOf(AICostService);
      expect(moduleRef.get(AICallRetentionService)).toBeInstanceOf(AICallRetentionService);
    } finally {
      await moduleRef.close();
    }
  });

  it("declares the AI cost controller (Story 34-10)", () => {
    const controllers = Reflect.getMetadata("controllers", AiModule) ?? [];
    expect(controllers).toEqual([AICostNestController]);
  });

  it("is imported by the root AppModule", () => {
    const source = fs.readFileSync(APP_MODULE_PATH, "utf-8");
    expect(source).toContain('import { AiModule } from "../modules/ai/nest/ai.module.js";');
    expect(source).toMatch(/imports:\s*\[[\s\S]*\bAiModule,/);
  });
});
