/**
 * @file apps/backend/src/modules/readers/nest/__tests__/readers.module.test.ts
 * @description Nest DI wiring test for `ReadersModule` (Epic 39 / Story 39-1):
 * the `PIVOT_SIGNAL` token resolves to the Epic 39 fixture, which reports the
 * pivot as not reached.
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ReadersModule } = await import("../readers.module.js");
const { PIVOT_SIGNAL, PIVOT_SIGNAL_FIXTURE } = await import("../../services/pivotSignal.js");

describe("ReadersModule PivotSignal wiring (Epic 39 / Story 39-1)", () => {
  it("binds PIVOT_SIGNAL to the fixture that reports the pivot as not reached", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ReadersModule],
    }).compile();

    try {
      const signal = moduleRef.get<typeof PIVOT_SIGNAL_FIXTURE>(PIVOT_SIGNAL);
      expect(signal).toBe(PIVOT_SIGNAL_FIXTURE);
      await expect(signal.isPivotReached("user-1")).resolves.toBe(false);
    } finally {
      await moduleRef.close();
    }
  });
});
