/**
 * @file apps/backend/src/modules/study/__tests__/study-queue-candidates.test.ts
 * @description Candidate-selection seam test (Epic 35 / Story 35-6) over the
 *   real `StudyQueueRepository` → `StudyQueueCandidateProvider` →
 *   `StudyQueueComposer` chain with a filtered Prisma double:
 *   - AC3: every HSK 1–2 word (including multi-tag and unranked rows) reaches
 *     the recognition seam; HSK 3-only words do not;
 *   - AC2: a seeded non-subset HSK 1–2 character never enters the writing block;
 *   - AC4: grammar enters the reading band only after Phase 1 passes, ordered
 *     by level and capped at 1/3 of the band.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { LEARNING_TRACKS } from "@mandarin/shared-constants";

interface SeedWord {
  id: string;
  simplified: string | null;
  pinyin: string | null;
  meaning: string | null;
  hskLevel: number | null;
  wordHskLevels: Array<{ hskLevel: number }>;
  isFoundationalAnchor: boolean;
  casualSpokenRank: number | null;
  frequencyRank: number | null;
}

interface SeedCharacter {
  id: string;
  glyph: string;
  definition: string | null;
  hskLevel: number;
  isHskHandwritingSubset: boolean;
  readings: unknown;
}

interface SeedGrammar {
  content_id: string;
  name: string;
  structure: string;
  explanation: string;
  hskLevel: number;
  sortOrder: number;
}

const seedWords: SeedWord[] = [
  {
    id: "w_anchor",
    simplified: "你好",
    pinyin: "nǐ hǎo",
    meaning: "hello",
    hskLevel: 1,
    wordHskLevels: [{ hskLevel: 1 }],
    isFoundationalAnchor: true,
    casualSpokenRank: 1,
    frequencyRank: 1,
  },
  {
    id: "w_multitag",
    simplified: "白",
    pinyin: "bái",
    meaning: "white",
    hskLevel: 3,
    wordHskLevels: [{ hskLevel: 1 }, { hskLevel: 3 }],
    isFoundationalAnchor: false,
    casualSpokenRank: null,
    frequencyRank: null,
  },
  {
    id: "w_unranked",
    simplified: "再见",
    pinyin: "zàijiàn",
    meaning: "goodbye",
    hskLevel: 2,
    wordHskLevels: [{ hskLevel: 2 }],
    isFoundationalAnchor: false,
    casualSpokenRank: null,
    frequencyRank: null,
  },
  {
    id: "w_hsk3",
    simplified: "先生",
    pinyin: "xiānsheng",
    meaning: "mister",
    hskLevel: 3,
    wordHskLevels: [{ hskLevel: 3 }],
    isFoundationalAnchor: false,
    casualSpokenRank: null,
    frequencyRank: null,
  },
  ...Array.from({ length: 20 }, (_, index) => {
    const level = index % 2 === 0 ? 1 : 2;
    return {
      id: `w_extra_${index + 1}`,
      simplified: `词${index + 1}`,
      pinyin: null,
      meaning: null,
      hskLevel: level,
      wordHskLevels: [{ hskLevel: level }],
      isFoundationalAnchor: false,
      casualSpokenRank: index === 6 ? 150 : null,
      frequencyRank: null,
    };
  }),
];

const seedCharacters: SeedCharacter[] = [
  {
    id: "ch_subset",
    glyph: "你",
    definition: "you",
    hskLevel: 1,
    isHskHandwritingSubset: true,
    readings: [{ pinyin: "nǐ" }],
  },
  {
    id: "ch_non_subset",
    glyph: "好",
    definition: "good",
    hskLevel: 1,
    isHskHandwritingSubset: false,
    readings: [{ pinyin: "hǎo" }],
  },
  {
    id: "ch_l3_subset",
    glyph: "爱",
    definition: "love",
    hskLevel: 3,
    isHskHandwritingSubset: true,
    readings: [{ pinyin: "ài" }],
  },
];

const seedGrammar: SeedGrammar[] = [
  {
    content_id: "gr_l2_a",
    name: "了 (le) completion",
    structure: "V + 了",
    explanation: "completed action",
    hskLevel: 2,
    sortOrder: 1,
  },
  {
    content_id: "gr_l1_b",
    name: "吗 (ma) question",
    structure: "S + V + O + 吗",
    explanation: "yes/no question",
    hskLevel: 1,
    sortOrder: 2,
  },
  {
    content_id: "gr_l1_a",
    name: "是 (shì) copula",
    structure: "A + 是 + B",
    explanation: "identity",
    hskLevel: 1,
    sortOrder: 1,
  },
  {
    content_id: "gr_l3",
    name: "把 (bǎ) disposal",
    structure: "Subj + 把 + Obj + V",
    explanation: "disposal",
    hskLevel: 3,
    sortOrder: 1,
  },
];

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    phaseGate: { findUnique: vi.fn() },
    word: {
      findMany: vi.fn(
        async (args: {
          where?: { wordHskLevels?: { some?: { hskLevel?: { in?: number[] } } } };
        }) => {
          const levels = args?.where?.wordHskLevels?.some?.hskLevel?.in ?? [];
          return seedWords.filter((word) =>
            word.wordHskLevels.some((tag) => levels.includes(tag.hskLevel)),
          );
        },
      ),
    },
    character: {
      findMany: vi.fn(
        async (args: {
          where?: { isHskHandwritingSubset?: boolean; hskLevel?: { in?: number[] } };
        }) => {
          const where = args?.where ?? {};
          return seedCharacters.filter(
            (character) =>
              (where.isHskHandwritingSubset === undefined ||
                character.isHskHandwritingSubset === where.isHskHandwritingSubset) &&
              (where.hskLevel?.in === undefined || where.hskLevel.in.includes(character.hskLevel)),
          );
        },
      ),
    },
    grammarPattern: {
      findMany: vi.fn(async (args: { where?: { hskLevel?: { in?: number[] } } }) => {
        const levels = args?.where?.hskLevel?.in ?? [];
        return seedGrammar
          .filter((pattern) => levels.includes(pattern.hskLevel))
          .slice()
          .sort((a, b) => a.hskLevel - b.hskLevel || a.sortOrder - b.sortOrder);
      }),
    },
    srsCardState: { findMany: vi.fn(async () => []) },
    phoneticClusterMember: { findMany: vi.fn(async () => []) },
    characterReading: { findMany: vi.fn(async () => []) },
  },
}));

const { prisma } = await import("../../../shared/infrastructure/database/client.js");
const { StudyQueueRepository } = await import("../repositories/StudyQueueRepository.js");
const { StudyQueueCandidateProvider } = await import("../services/StudyQueueCandidateProvider.js");
const { StudyQueueComposer } = await import("../services/StudyQueueComposer.js");

const REGISTERED = { userId: "user-1" };

describe("study queue candidate seam (Epic 35 / Story 35-6)", () => {
  let repository: InstanceType<typeof StudyQueueRepository>;
  let provider: InstanceType<typeof StudyQueueCandidateProvider>;
  let composer: InstanceType<typeof StudyQueueComposer>;

  beforeEach(() => {
    vi.mocked(prisma.srsCardState.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.phoneticClusterMember.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.characterReading.findMany).mockResolvedValue([] as never);
    repository = new StudyQueueRepository();
    provider = new StudyQueueCandidateProvider(repository);
    composer = new StudyQueueComposer(provider);
  });

  it("keeps every HSK 1–2 word reachable in the recognition seam (AC3)", async () => {
    const pools = await provider.loadCandidates({
      identity: REGISTERED,
      phase1Passed: false,
    });

    const expectedHsk12Ids = seedWords
      .filter((word) => word.wordHskLevels.some((tag) => tag.hskLevel === 1 || tag.hskLevel === 2))
      .map((word) => word.id);
    const wordIds = pools.reading_recognition.map((candidate) => candidate.itemId);
    expect(wordIds).toEqual(expectedHsk12Ids);
    expect(wordIds).toContain("w_anchor");
    expect(wordIds).toContain("w_multitag");
    expect(wordIds).toContain("w_unranked");
    expect(wordIds).not.toContain("w_hsk3");
    // Multi-level tag word is included once, with its lowest HSK 1–2 level.
    expect(wordIds.filter((id) => id === "w_multitag")).toHaveLength(1);
    expect(
      pools.reading_recognition.find((candidate) => candidate.itemId === "w_multitag")?.hskLevel,
    ).toBe(1);
  });

  it("never lets a seeded non-subset character enter the writing block (AC2)", async () => {
    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const writingItems =
      response.blocks.find((block) => block.skillMode === "writing")?.items ?? [];
    expect(writingItems.map((item) => item.itemId)).toEqual(["ch_subset"]);
    expect(writingItems.some((item) => item.itemId === "ch_non_subset")).toBe(false);
    expect(writingItems.some((item) => item.itemId === "ch_l3_subset")).toBe(false);
  });

  it("orders grammar by level after Phase 1 and omits it before Phase 1 (AC4)", async () => {
    const beforePhase1 = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });
    const readingBeforePhase1 =
      beforePhase1.blocks.find((block) => block.skillMode === "reading_recognition")?.items ?? [];
    expect(readingBeforePhase1.some((item) => item.itemType === "grammar")).toBe(false);

    const afterPhase1 = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: true,
      limit: 20,
    });
    const readingAfterPhase1 =
      afterPhase1.blocks.find((block) => block.skillMode === "reading_recognition")?.items ?? [];
    const grammarItems = readingAfterPhase1.filter((item) => item.itemType === "grammar");

    // Reading band capacity is the words (grammar is never capacity), so the
    // reading band stays at its allocated 9 items; capital = floor(9 / 3) = 3.
    const readingBand = afterPhase1.bands.find((band) => band.skillMode === "reading_recognition");
    expect(readingBand?.count).toBe(9);
    expect(grammarItems.length).toBeLessThanOrEqual(Math.floor((readingBand?.count ?? 0) / 3));
    // HSK 1 patterns precede the HSK 2 pattern; the HSK 3 pattern is excluded.
    expect(grammarItems.map((item) => item.itemId)).toEqual(["gr_l1_a", "gr_l1_b", "gr_l2_a"]);
    expect(grammarItems.map((item) => item.hskLevel)).toEqual([1, 1, 2]);
    expect(grammarItems.some((item) => item.itemId === "gr_l3")).toBe(false);
    expect(grammarItems.every((item) => item.skillDimension === null)).toBe(true);
  });

  it("suppresses audio_intro for a mastered audio_spoken word but keeps production eligible (AC10)", async () => {
    vi.mocked(prisma.srsCardState.findMany).mockResolvedValue([
      {
        itemType: "word",
        itemId: "w_anchor",
        skillDimension: "audio_spoken",
        studyCount: 4,
        stabilityDays: 21,
        productionSuccessCount: 3,
        productionSessionCount: 2,
      },
    ] as never);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const listening = response.blocks.find((block) => block.skillMode === "listening_speaking");
    const anchored = listening?.items.filter((item) => item.itemId === "w_anchor") ?? [];
    expect(anchored).toHaveLength(1);
    expect(anchored[0].kind).toBe("word_production");
    expect(
      listening?.items.some((item) => item.itemId === "w_anchor" && item.kind === "audio_intro"),
    ).toBe(false);
    // Non-mastered words are served as beginner audio drills.
    expect(listening?.items.some((item) => item.kind === "audio_intro")).toBe(true);
    expect(listening?.items.some((item) => item.kind === "chunk_frame")).toBe(true);
  });

  it("emits chunk frames in the listening/speaking band for a band of ≥ 3 (AC12)", async () => {
    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const listeningBand = response.bands.find((band) => band.skillMode === "listening_speaking");
    const listening = response.blocks.find((block) => block.skillMode === "listening_speaking");
    const chunkItems = listening?.items.filter((item) => item.kind === "chunk_frame") ?? [];

    // Writing pool has 1 candidate → 1 seat spills into listening: 10/9/1.
    expect(listeningBand?.count).toBe(10);
    expect(listening?.items).toHaveLength(10);
    expect(chunkItems).toHaveLength(2);
    expect(chunkItems.every((item) => item.chunkFrame !== undefined)).toBe(true);
    expect(chunkItems.every((item) => item.skillMode === "listening_speaking")).toBe(true);
  });

  it("fast_casual: ranked words lead both bands, no writing is read and no grammar enters (Story 38-2)", async () => {
    vi.mocked(prisma.character.findMany).mockClear();
    vi.mocked(prisma.grammarPattern.findMany).mockClear();

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.FAST_CASUAL,
      phase1Passed: true,
      limit: 20,
    });

    expect(response.activeTrack).toBe("fast_casual");
    expect(response.blocks.map((block) => block.skillMode)).toEqual([
      "listening_speaking",
      "reading_recognition",
    ]);
    const listening = response.blocks[0].items.filter((item) => item.kind !== "chunk_frame");
    const reading = response.blocks[1].items;
    expect(listening.slice(0, 2).map((item) => item.itemId)).toEqual(["w_anchor", "w_extra_7"]);
    expect(reading.slice(0, 2).map((item) => item.itemId)).toEqual(["w_anchor", "w_extra_7"]);
    const items = response.blocks.flatMap((block) => block.items);
    expect(items.some((item) => item.skillDimension === "handwriting")).toBe(false);
    expect(items.some((item) => item.itemType === "grammar")).toBe(false);
    expect(prisma.character.findMany).not.toHaveBeenCalled();
    expect(prisma.grammarPattern.findMany).not.toHaveBeenCalled();
  });
});
