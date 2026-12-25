/**
 * @file apps/backend/src/modules/study/nest/__tests__/study.module.test.ts
 * @description Nest DI wiring test for `StudyModule` (Epic 35 / Story 35-5):
 *   the module compiles on its own, resolves the controller and composer
 *   services, binds the candidate-provider seam, and satisfies
 *   `RequireToneGateGuard`'s dependencies through `GuardsModule`/`SharedModule`
 *   without duplicating guard logic.
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { StudyModule } = await import("../study.module.js");
const { StudyNestController } = await import("../study-nest.controller.js");
const { StudyQueueService } = await import("../../services/StudyQueueService.js");
const { StudyQueueComposer } = await import("../../services/StudyQueueComposer.js");
const { StudyQueueRepository } = await import("../../repositories/StudyQueueRepository.js");
const { StudyQueueCandidateProvider } =
  await import("../../services/StudyQueueCandidateProvider.js");
const { STUDY_CANDIDATE_PROVIDER } = await import("../../types/index.js");
const { OptionalAuthGuard } = await import("../../../../nest/guards/optional-auth.guard.js");
const { RequireToneGateGuard } = await import("../../../../nest/guards/require-tone-gate.guard.js");
const { ToneGatePassRepository } =
  await import("../../../../shared/infrastructure/repositories/ToneGatePassRepository.js");
const { ToneGateTokenService } =
  await import("../../../../shared/infrastructure/security/ToneGateTokenService.js");

describe("StudyModule DI wiring (Epic 35 / Story 35-5)", () => {
  it("resolves the controller, composer stack and guard dependencies", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [StudyModule],
    }).compile();

    try {
      expect(moduleRef.get(StudyNestController)).toBeInstanceOf(StudyNestController);
      expect(moduleRef.get(StudyQueueService)).toBeInstanceOf(StudyQueueService);
      expect(moduleRef.get(StudyQueueComposer)).toBeInstanceOf(StudyQueueComposer);
      expect(moduleRef.get(StudyQueueRepository)).toBeInstanceOf(StudyQueueRepository);
      expect(moduleRef.get(STUDY_CANDIDATE_PROVIDER)).toBeInstanceOf(StudyQueueCandidateProvider);

      // GuardsModule + SharedModule satisfy the guard providers without
      // re-registering them in StudyModule.
      expect(moduleRef.get(OptionalAuthGuard)).toBeInstanceOf(OptionalAuthGuard);
      expect(moduleRef.get(RequireToneGateGuard)).toBeInstanceOf(RequireToneGateGuard);
      expect(moduleRef.get(ToneGatePassRepository)).toBeInstanceOf(ToneGatePassRepository);
      expect(moduleRef.get(ToneGateTokenService)).toBeInstanceOf(ToneGateTokenService);
    } finally {
      await moduleRef.close();
    }
  });
});
