/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/services/__tests__/curriculum-hsk-admin.service.test.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): unit tests for the admin HSK-level write path
 *   with a mocked repository. Proves the audit record carries who, when, what and the before and
 *   after values, and that a repository failure propagates (no swallowed write).
 */

import { describe, it, expect, vi } from "vitest";
import type { AuditRecord } from "../../../audit/index.js";
import type { CurriculumHskRepository } from "../../repositories/curriculum-hsk.repository.js";
import { CurriculumHskAdminService } from "../curriculum-hsk-admin.service.js";

const ACTOR = "admin-user-1";
const FIXED_NOW = new Date("2026-12-23T10:00:00.000Z");

function makeRepository(): {
  repository: CurriculumHskRepository;
  applyWordHskLevel: ReturnType<typeof vi.fn>;
  applyCharacterHskLevel: ReturnType<typeof vi.fn>;
} {
  const applyWordHskLevel = vi.fn(
    async (
      wordId: string,
      hskLevel: number,
      build: (p: { previousHskLevel: number | null }) => AuditRecord,
    ) => {
      build({ previousHskLevel: 1 });
      return { wordId, hskLevel };
    },
  );
  const applyCharacterHskLevel = vi.fn(
    async (
      characterId: string,
      hskLevel: number,
      build: (p: { previousHskLevel: number | null }) => AuditRecord,
    ) => {
      build({ previousHskLevel: null });
      return { characterId, hskLevel };
    },
  );
  return {
    repository: { applyWordHskLevel, applyCharacterHskLevel } as unknown as CurriculumHskRepository,
    applyWordHskLevel,
    applyCharacterHskLevel,
  };
}

describe("CurriculumHskAdminService.setWordHskLevel", () => {
  it("builds a CURRICULUM_EDIT audit record with the before and after level", async () => {
    const { repository, applyWordHskLevel } = makeRepository();
    const service = new CurriculumHskAdminService(repository, () => FIXED_NOW);

    const row = await service.setWordHskLevel({
      actorUserId: ACTOR,
      wordId: "w_00001",
      hskLevel: 2,
    });

    expect(row).toEqual({ wordId: "w_00001", hskLevel: 2 });
    expect(applyWordHskLevel).toHaveBeenCalledTimes(1);
    const [wordId, hskLevel, build] = applyWordHskLevel.mock.calls[0];
    expect(wordId).toBe("w_00001");
    expect(hskLevel).toBe(2);
    const audit = (build as (p: { previousHskLevel: number | null }) => AuditRecord)({
      previousHskLevel: 1,
    });
    expect(audit).toEqual({
      actorUserId: ACTOR,
      action: "CURRICULUM_EDIT",
      targetType: "word",
      targetId: "w_00001",
      occurredAt: FIXED_NOW,
      details: { previousHskLevel: 1, hskLevel: 2 },
    });
  });

  it("propagates a repository failure so the caller sees no success", async () => {
    const { repository, applyWordHskLevel } = makeRepository();
    applyWordHskLevel.mockRejectedValueOnce(new Error("db down"));
    const service = new CurriculumHskAdminService(repository, () => FIXED_NOW);

    await expect(
      service.setWordHskLevel({ actorUserId: ACTOR, wordId: "w_00001", hskLevel: 2 }),
    ).rejects.toThrow("db down");
  });
});

describe("CurriculumHskAdminService.setCharacterHskLevel", () => {
  it("records a null before-value when the character had no level", async () => {
    const { repository, applyCharacterHskLevel } = makeRepository();
    const service = new CurriculumHskAdminService(repository, () => FIXED_NOW);

    const row = await service.setCharacterHskLevel({
      actorUserId: ACTOR,
      characterId: "ch_1001",
      hskLevel: 3,
    });

    expect(row).toEqual({ characterId: "ch_1001", hskLevel: 3 });
    const [, , build] = applyCharacterHskLevel.mock.calls[0];
    const audit = (build as (p: { previousHskLevel: number | null }) => AuditRecord)({
      previousHskLevel: null,
    });
    expect(audit).toMatchObject({
      action: "CURRICULUM_EDIT",
      targetType: "character",
      targetId: "ch_1001",
      details: { previousHskLevel: null, hskLevel: 3 },
    });
  });
});
