/**
 * @file apps/backend/src/modules/activity/__tests__/activity.module.test.ts
 * @description Nest DI wiring test for `ActivityModule` (Epic 32 / Story 32-3):
 *   the module compiles on its own, resolves `ActivityService` (factory-
 *   injected with `ActivityEventRepository`), declares no controllers and is
 *   imported by the root `AppModule`.
 */
import { describe, it, expect, vi } from "vitest";
import { Test } from "@nestjs/testing";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph
// (mirrors goal-router.module.test.ts).
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ActivityModule } = await import("../nest/activity.module.js");
const { ActivityService } = await import("../services/ActivityService.js");
const { ActivityRetentionService } = await import("../services/ActivityRetentionService.js");
const { ActivityEventRepository } = await import("../repositories/ActivityEventRepository.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_MODULE_PATH = path.resolve(__dirname, "../../../nest/app.module.ts");

describe("ActivityModule DI wiring (Story 32-3)", () => {
  it("resolves ActivityService and its repository through the module", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ActivityModule],
    }).compile();

    try {
      const service = moduleRef.get(ActivityService);
      expect(service).toBeInstanceOf(ActivityService);
      expect(typeof service.record).toBe("function");
      expect(typeof service.drain).toBe("function");
      expect(moduleRef.get(ActivityEventRepository)).toBeInstanceOf(ActivityEventRepository);
    } finally {
      await moduleRef.close();
    }
  });

  it("resolves ActivityRetentionService and runs partition ensure at init with a mocked repository", async () => {
    const ensureMonthPartition = vi.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      imports: [ActivityModule],
    })
      .overrideProvider(ActivityEventRepository)
      .useValue({ ensureMonthPartition, insert: vi.fn() })
      .compile();

    try {
      const retention = moduleRef.get(ActivityRetentionService);
      expect(retention).toBeInstanceOf(ActivityRetentionService);
      await moduleRef.init();
      expect(ensureMonthPartition).toHaveBeenCalledTimes(2);
    } finally {
      await moduleRef.close();
    }
  });

  it("declares no controllers", () => {
    const controllers = Reflect.getMetadata("controllers", ActivityModule) ?? [];
    expect(controllers).toEqual([]);
  });

  it("is imported by the root AppModule", () => {
    const source = fs.readFileSync(APP_MODULE_PATH, "utf-8");
    expect(source).toContain(
      'import { ActivityModule } from "../modules/activity/nest/activity.module.js";',
    );
    expect(source).toMatch(/imports:\s*\[[\s\S]*\bActivityModule,/);
  });
});
