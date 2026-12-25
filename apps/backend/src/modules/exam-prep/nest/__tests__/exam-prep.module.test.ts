/**
 * @file apps/backend/src/modules/exam-prep/nest/__tests__/exam-prep.module.test.ts
 * @description Nest DI wiring test for `ExamPrepModule` (Epic 46 / Story 46-4).
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { ExamPrepModule } = await import("../exam-prep.module.js");
const { ExamPrepNestController } = await import("../exam-prep-nest.controller.js");
const { ExamMockService } = await import("../../services/ExamMockService.js");

describe("ExamPrepModule DI wiring (Story 46-4)", () => {
  it("resolves the controller and ExamMockService", async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ExamPrepModule] }).compile();
    try {
      expect(moduleRef.get(ExamPrepNestController)).toBeInstanceOf(ExamPrepNestController);
      expect(moduleRef.get(ExamMockService)).toBeInstanceOf(ExamMockService);
    } finally {
      await moduleRef.close();
    }
  });
});
