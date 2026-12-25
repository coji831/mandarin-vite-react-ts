/**
 * @file apps/backend/src/modules/pivot/nest/__tests__/pivot.module.test.ts
 * @description Nest DI wiring test for `PivotModule` (Epic 40 / Story 40-5): the module
 * resolves `PivotStatusService` through its own registered `PivotRepository` and the
 * imported `ActivityService`, with no `new` in a factory reaching another module.
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { PivotModule } = await import("../pivot.module.js");
const { PivotStatusService } = await import("../../services/pivotStatus.js");
const { PivotRepository } = await import("../../repositories/PivotRepository.js");

describe("PivotModule DI wiring (Epic 40 / Story 40-5)", () => {
  it("exports a PivotStatusService that answers isPivotReached for a missing user as false", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PivotModule],
    }).compile();

    try {
      const service = moduleRef.get(PivotStatusService);
      expect(service).toBeInstanceOf(PivotStatusService);
      await expect(service.isPivotReached("")).resolves.toBe(false);
    } finally {
      await moduleRef.close();
    }
  });

  it("registers PivotRepository inside the module so the status service is built from it", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PivotModule],
    }).compile();

    try {
      expect(moduleRef.get(PivotRepository)).toBeInstanceOf(PivotRepository);
    } finally {
      await moduleRef.close();
    }
  });
});
