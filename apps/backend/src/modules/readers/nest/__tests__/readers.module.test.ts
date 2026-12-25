/**
 * @file apps/backend/src/modules/readers/nest/__tests__/readers.module.test.ts
 * @description Nest DI wiring test for `ReadersModule` (Epic 39 / Story 39-1):
 * the `PIVOT_SIGNAL` token resolves to a real provider (Epic 40 / Story 40-5),
 * not the Epic 39 always-false fixture.
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ReadersModule } = await import("../readers.module.js");
const { PIVOT_SIGNAL } = await import("../../services/pivotSignal.js");

describe("ReadersModule PivotSignal wiring (Epic 39 / Story 39-1)", () => {
  it("binds PIVOT_SIGNAL to a real provider with an isPivotReached function", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ReadersModule],
    }).compile();

    try {
      const signal = moduleRef.get<{ isPivotReached(userId: string): Promise<boolean> }>(
        PIVOT_SIGNAL,
      );
      expect(typeof signal.isPivotReached).toBe("function");
      await expect(signal.isPivotReached("")).resolves.toBe(false);
    } finally {
      await moduleRef.close();
    }
  });
});
