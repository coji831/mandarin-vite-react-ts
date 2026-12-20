/**
 * @file apps/backend/src/modules/bridge/services/__tests__/BridgeCarryoverService.test.ts
 * @description Epic 41 / Story 41-7 prerequisite: the read-only carryover service. The repository
 *   is mocked; the test proves the read writes nothing and reads only the caller's rows.
 */
import { describe, it, expect, vi } from "vitest";
import { BridgeCarryoverService } from "../BridgeCarryoverService.js";
import type { BridgeRepository } from "../../repositories/BridgeRepository.js";

const catalog = {
  hsk12Characters: [{ itemId: "好", isHskHandwritingSubset: true }],
  hsk12Words: [{ itemId: "你好" }, { itemId: "学生" }],
  grammarPatterns: [{ contentId: "g1", examples: [] }],
};

function makeRepository(rows: unknown[]) {
  return {
    listLearnerRows: vi.fn().mockResolvedValue(rows),
    loadCatalog: vi.fn().mockResolvedValue(catalog),
    runInTransaction: vi.fn(),
    createTransition: vi.fn(),
    markBridgeItemCompleted: vi.fn(),
  };
}

describe("BridgeCarryoverService.read (Epic 41 / Story 41-7 prerequisite)", () => {
  it("returns zeros for a learner with no SRS rows, with the full universe as residual", async () => {
    const repository = makeRepository([]);
    const service = new BridgeCarryoverService(repository as unknown as BridgeRepository);

    const summary = await service.read("user-empty");

    expect(repository.listLearnerRows).toHaveBeenCalledWith("user-empty");
    expect(summary).toEqual({
      carriedAudioCount: 0,
      carriedRecognitionCount: 0,
      residualByTier: {
        tier_1_recognition: 1,
        tier_2_handwriting: 1,
        tier_3_grammar: 1,
        tier_4_unseen_hsk: 2,
      },
    });
  });

  it("writes nothing and never opens a transaction", async () => {
    const repository = makeRepository([]);
    const service = new BridgeCarryoverService(repository as unknown as BridgeRepository);

    await service.read("user-1");

    expect(repository.runInTransaction).not.toHaveBeenCalled();
    expect(repository.createTransition).not.toHaveBeenCalled();
    expect(repository.markBridgeItemCompleted).not.toHaveBeenCalled();
  });

  it("counts a recognised character as carried recognition and credits its tier 1 residual", async () => {
    const rows = [
      {
        itemType: "character",
        itemId: "好",
        skillDimension: "digital_recognition",
        studyCount: 2,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
      },
    ];
    const repository = makeRepository(rows);
    const service = new BridgeCarryoverService(repository as unknown as BridgeRepository);

    const summary = await service.read("user-1");

    expect(summary.carriedRecognitionCount).toBe(1);
    expect(summary.residualByTier.tier_1_recognition).toBe(0);
  });
});
