/**
 * @file apps/backend/src/modules/study/repositories/__tests__/StudyQueueRepository.test.ts
 * @description Unit tests for `StudyQueueRepository` (Epic 35 / Story 35-5):
 *   PhaseGate profile defaults and the simple HSK 1–2 candidate queries.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    phaseGate: { findUnique: vi.fn() },
    word: { findMany: vi.fn() },
    character: { findMany: vi.fn() },
  },
}));

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { StudyQueueRepository } from "../StudyQueueRepository.js";

describe("StudyQueueRepository (Epic 35 / Story 35-5)", () => {
  let repository: StudyQueueRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new StudyQueueRepository();
  });

  it("reads the learner's track and phase1Passed from PhaseGate", async () => {
    vi.mocked(prisma.phaseGate.findUnique).mockResolvedValue({
      track: "standard_hsk",
      phase1Passed: true,
    } as never);

    await expect(repository.findLearnerProfile({ userId: "user-1" })).resolves.toEqual({
      track: "standard_hsk",
      phase1Passed: true,
    });
    expect(prisma.phaseGate.findUnique).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      select: { track: true, phase1Passed: true },
    });
  });

  it("treats a missing PhaseGate row as no track with phase1 not passed", async () => {
    vi.mocked(prisma.phaseGate.findUnique).mockResolvedValue(null);

    await expect(repository.findLearnerProfile({ userId: "user-2" })).resolves.toEqual({
      track: null,
      phase1Passed: false,
    });
  });

  it("queries the deduped HSK 1–2 word pool with a deterministic order and bounded take", async () => {
    const rows = [
      { id: "w_1", simplified: "你好", pinyin: "nǐ hǎo", meaning: "hello", hskLevel: 1 },
    ];
    vi.mocked(prisma.word.findMany).mockResolvedValue(rows as never);

    await expect(repository.findHsk12Words(40)).resolves.toEqual(rows);
    expect(prisma.word.findMany).toHaveBeenCalledWith({
      where: {
        simplified: { not: null },
        wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
      },
      select: {
        id: true,
        simplified: true,
        pinyin: true,
        meaning: true,
        hskLevel: true,
      },
      orderBy: [{ frequencyRank: "asc" }, { id: "asc" }],
      take: 40,
    });
  });

  it("queries the HSK 1–2 character pool for the writing band", async () => {
    const rows = [
      { id: "ch_1", glyph: "你", definition: "you", hskLevel: 1, readings: [{ pinyin: "nǐ" }] },
    ];
    vi.mocked(prisma.character.findMany).mockResolvedValue(rows as never);

    await expect(repository.findWritingCharacters(30)).resolves.toEqual(rows);
    expect(prisma.character.findMany).toHaveBeenCalledWith({
      where: { hskLevel: { in: [1, 2] } },
      select: {
        id: true,
        glyph: true,
        definition: true,
        hskLevel: true,
        readings: true,
      },
      orderBy: [{ hskLevel: "asc" }, { id: "asc" }],
      take: 30,
    });
  });
});
