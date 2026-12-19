/**
 * @file apps/backend/src/modules/study/repositories/__tests__/StudyQueueRepository.test.ts
 * @description Unit tests for `StudyQueueRepository` (Epic 35 / Story 35-5 and
 *   35-6): PhaseGate profile defaults, the full deduped HSK 1–2 word pool
 *   (hints order only, never exclude), the strict writing-subset filter, the
 *   grammar level ordering, the confusable grouping read and the learner SRS
 *   row read.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    phaseGate: { findUnique: vi.fn() },
    word: { findMany: vi.fn() },
    character: { findMany: vi.fn() },
    grammarPattern: { findMany: vi.fn() },
    srsCardState: { findMany: vi.fn() },
    phoneticClusterMember: { findMany: vi.fn() },
    characterReading: { findMany: vi.fn() },
  },
}));

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { StudyQueueRepository } from "../StudyQueueRepository.js";

describe("StudyQueueRepository (Epic 35 / Story 35-5, 35-6)", () => {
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

  it("queries the FULL HSK 1–2 word pool with ordering hints only (no exclusion, no take)", async () => {
    vi.mocked(prisma.word.findMany).mockResolvedValue([] as never);

    await repository.findHsk12Words();

    const call = vi.mocked(prisma.word.findMany).mock.calls[0][0];
    expect(call?.where).toEqual({
      wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
    });
    expect(call?.orderBy).toEqual([
      { isFoundationalAnchor: "desc" },
      { casualSpokenRank: { sort: "asc", nulls: "last" } },
      { frequencyRank: { sort: "asc", nulls: "last" } },
      { id: "asc" },
    ]);
    // No `take` and no hint-based exclusion: every HSK 1–2 word reaches the seam.
    expect(call).not.toHaveProperty("take");
    expect(JSON.stringify(call?.where)).not.toContain("casualSpokenRank");
    expect(JSON.stringify(call?.where)).not.toContain("isFoundationalAnchor");
    expect(JSON.stringify(call?.where)).not.toContain("frequencyRank");
    expect(JSON.stringify(call?.where)).not.toContain("simplified");
  });

  it("maps the HSK 1–2 tag level and returns a word without hint values (reachability)", async () => {
    vi.mocked(prisma.word.findMany).mockResolvedValue([
      {
        id: "w_1",
        simplified: "你好",
        pinyin: "nǐ hǎo",
        meaning: "hello",
        hskLevel: 1,
        wordHskLevels: [{ hskLevel: 1 }],
      },
      {
        id: "w_2",
        simplified: null,
        pinyin: null,
        meaning: "no hints",
        hskLevel: null,
        wordHskLevels: [{ hskLevel: 2 }, { hskLevel: 3 }],
      },
    ] as never);

    await expect(repository.findHsk12Words()).resolves.toEqual([
      { id: "w_1", simplified: "你好", pinyin: "nǐ hǎo", meaning: "hello", hskLevel: 1 },
      { id: "w_2", simplified: null, pinyin: null, meaning: "no hints", hskLevel: 2 },
    ]);
  });

  it("carries casualSpokenRank onto ranked words only (Story 38-2)", async () => {
    vi.mocked(prisma.word.findMany).mockResolvedValue([
      {
        id: "w_r",
        simplified: "我",
        pinyin: "wǒ",
        meaning: "I",
        hskLevel: 1,
        casualSpokenRank: 3,
        wordHskLevels: [{ hskLevel: 1 }],
      },
      {
        id: "w_n",
        simplified: "你",
        pinyin: "nǐ",
        meaning: "you",
        hskLevel: 1,
        casualSpokenRank: null,
        wordHskLevels: [{ hskLevel: 1 }],
      },
    ] as never);

    const words = await repository.findHsk12Words();

    expect(words[0].casualSpokenRank).toBe(3);
    expect(words[1]).not.toHaveProperty("casualSpokenRank");
    expect(vi.mocked(prisma.word.findMany).mock.calls[0][0]?.select).toMatchObject({
      casualSpokenRank: true,
    });
  });

  it("dedupes multi-level tagged words by wordId and keeps the lowest HSK 1–2 tag", async () => {
    vi.mocked(prisma.word.findMany).mockResolvedValue([
      {
        id: "w_1",
        simplified: "白",
        pinyin: "bái",
        meaning: "white",
        hskLevel: 3,
        wordHskLevels: [{ hskLevel: 3 }, { hskLevel: 1 }],
      },
      {
        id: "w_1",
        simplified: "白",
        pinyin: "bái",
        meaning: "white",
        hskLevel: 3,
        wordHskLevels: [{ hskLevel: 1 }, { hskLevel: 3 }],
      },
      {
        id: "w_2",
        simplified: "好",
        pinyin: "hǎo",
        meaning: "good",
        hskLevel: 1,
        wordHskLevels: [{ hskLevel: 2 }],
      },
    ] as never);

    await expect(repository.findHsk12Words()).resolves.toEqual([
      { id: "w_1", simplified: "白", pinyin: "bái", meaning: "white", hskLevel: 1 },
      { id: "w_2", simplified: "好", pinyin: "hǎo", meaning: "good", hskLevel: 2 },
    ]);
  });

  it("queries only HSK 1–2 handwriting-subset characters for the writing band", async () => {
    const rows = [
      { id: "ch_1", glyph: "你", definition: "you", hskLevel: 1, readings: [{ pinyin: "nǐ" }] },
    ];
    vi.mocked(prisma.character.findMany).mockResolvedValue(rows as never);

    await expect(repository.findWritingCharacters()).resolves.toEqual(rows);
    const call = vi.mocked(prisma.character.findMany).mock.calls[0][0];
    expect(call?.where).toEqual({
      isHskHandwritingSubset: true,
      hskLevel: { in: [1, 2] },
    });
    expect(call).not.toHaveProperty("take");
  });

  it("rejects a seeded non-subset HSK 1–2 character at the query (AC2)", async () => {
    const seeded = [
      { id: "ch_subset", glyph: "你", hskLevel: 1, isHskHandwritingSubset: true },
      { id: "ch_non_subset", glyph: "好", hskLevel: 1, isHskHandwritingSubset: false },
      { id: "ch_l3_subset", glyph: "爱", hskLevel: 3, isHskHandwritingSubset: true },
    ];
    vi.mocked(prisma.character.findMany).mockImplementation(((args: {
      where?: { isHskHandwritingSubset?: boolean; hskLevel?: { in?: number[] } };
    }) => {
      const where = args?.where ?? {};
      return Promise.resolve(
        seeded.filter(
          (character) =>
            (where.isHskHandwritingSubset === undefined ||
              character.isHskHandwritingSubset === where.isHskHandwritingSubset) &&
            (where.hskLevel?.in === undefined || where.hskLevel.in.includes(character.hskLevel)),
        ),
      );
    }) as never);

    const rows = await repository.findWritingCharacters();

    expect(rows.map((row) => row.id)).toEqual(["ch_subset"]);
  });

  it("queries HSK 1–2 grammar patterns ordered by level then sortOrder (AC4)", async () => {
    vi.mocked(prisma.grammarPattern.findMany).mockResolvedValue([
      {
        content_id: "gr_0001",
        name: "是 (shì) copula",
        structure: "A + 是 + B",
        explanation: "identity",
        hskLevel: 1,
        sortOrder: 1,
      },
      {
        content_id: "gr_0009",
        name: "了 (le) completion",
        structure: "V + 了",
        explanation: "completed action",
        hskLevel: 2,
        sortOrder: 2,
      },
    ] as never);

    await expect(repository.findHsk12GrammarPatterns()).resolves.toEqual([
      {
        contentId: "gr_0001",
        name: "是 (shì) copula",
        structure: "A + 是 + B",
        explanation: "identity",
        hskLevel: 1,
        sortOrder: 1,
      },
      {
        contentId: "gr_0009",
        name: "了 (le) completion",
        structure: "V + 了",
        explanation: "completed action",
        hskLevel: 2,
        sortOrder: 2,
      },
    ]);
    expect(prisma.grammarPattern.findMany).toHaveBeenCalledWith({
      where: { hskLevel: { in: [1, 2] } },
      select: {
        content_id: true,
        name: true,
        structure: true,
        explanation: true,
        hskLevel: true,
        sortOrder: true,
      },
      orderBy: [{ hskLevel: "asc" }, { sortOrder: "asc" }],
    });
  });

  it("reads confusable groupings from phonetic cluster members and homophone readings restricted to the word glyphs (F8)", async () => {
    const glyphs = ["清", "情", "好", "郝", "你", "清"];
    vi.mocked(prisma.phoneticClusterMember.findMany).mockResolvedValue([
      { clusterId: "pc_0001", characterId: "清" },
      { clusterId: "pc_0001", characterId: "情" },
      // A glyph in two clusters keeps the first (clusterId asc) membership.
      { clusterId: "pc_0002", characterId: "清" },
    ] as never);
    vi.mocked(prisma.characterReading.findMany).mockResolvedValue([
      // `hao:3` is shared by two glyphs → homophone group.
      { pinyin: "hao", tone: 3, character: { glyph: "好" } },
      { pinyin: "hao", tone: 3, character: { glyph: "郝" } },
      // A singleton reading is not a homophone group.
      { pinyin: "ni", tone: 3, character: { glyph: "你" } },
    ] as never);

    await expect(repository.findConfusableGrouping(glyphs)).resolves.toEqual({
      phoneticClusterByGlyph: { 清: "pc_0001", 情: "pc_0001" },
      homophoneGroupByGlyph: { 好: "hao:3", 郝: "hao:3" },
    });

    const expectedGlyphs = ["清", "情", "好", "郝", "你"];
    expect(prisma.phoneticClusterMember.findMany).toHaveBeenCalledWith({
      where: { characterId: { in: expectedGlyphs } },
      select: { clusterId: true, characterId: true },
      orderBy: [{ clusterId: "asc" }, { sequenceOrder: "asc" }],
    });
    expect(prisma.characterReading.findMany).toHaveBeenCalledWith({
      where: { character: { glyph: { in: expectedGlyphs } } },
      select: {
        pinyin: true,
        tone: true,
        character: { select: { glyph: true } },
      },
      orderBy: [{ pinyin: "asc" }, { tone: "asc" }],
    });
  });

  it("short-circuits the confusable read when the HSK 1–2 word glyph set is empty (F8)", async () => {
    await expect(repository.findConfusableGrouping([])).resolves.toEqual({
      phoneticClusterByGlyph: {},
      homophoneGroupByGlyph: {},
    });

    expect(prisma.phoneticClusterMember.findMany).not.toHaveBeenCalled();
    expect(prisma.characterReading.findMany).not.toHaveBeenCalled();
  });

  it("reads the learner's SRS rows for recognition selection with mastery evidence", async () => {
    const rows = [
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "digital_recognition",
        studyCount: 1,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
      },
    ];
    vi.mocked(prisma.srsCardState.findMany).mockResolvedValue(rows as never);

    await expect(repository.findLearnerSrsRows("user-1")).resolves.toEqual(rows);
    expect(prisma.srsCardState.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      select: {
        itemType: true,
        itemId: true,
        skillDimension: true,
        studyCount: true,
        stabilityDays: true,
        productionSuccessCount: true,
        productionSessionCount: true,
      },
    });
  });
});
