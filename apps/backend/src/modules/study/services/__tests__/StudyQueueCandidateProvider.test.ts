/**
 * @file apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts
 * @description Unit tests for the candidate source (Epic 35 / Story 35-5,
 *   candidate rules from Story 35-6; PS-02 audio suppression and confusable
 *   group keys from Story 35-7): band mapping, skill dimensions, kinds and
 *   front/back projections, full recognition reachability, wordId dedupe,
 *   studied ordering (null-dimension row = unstudied), grammar gating,
 *   audio_intro mastery suppression, confusable grouping and empty-pool
 *   degradation.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  confusableGroupForWord,
  StudyQueueCandidateProvider,
} from "../StudyQueueCandidateProvider.js";
import type {
  StudyCharacterRow,
  StudyConfusableGrouping,
  StudyGrammarRow,
  StudySrsRow,
  StudyWordRow,
} from "../../types/index.js";

const EMPTY_GROUPING: StudyConfusableGrouping = {
  phoneticClusterByGlyph: {},
  homophoneGroupByGlyph: {},
};

describe("StudyQueueCandidateProvider (Epic 35 / Story 35-5, 35-6, 35-7)", () => {
  let repository: {
    findHsk12Words: ReturnType<typeof vi.fn>;
    findWritingCharacters: ReturnType<typeof vi.fn>;
    findHsk12GrammarPatterns: ReturnType<typeof vi.fn>;
    findLearnerSrsRows: ReturnType<typeof vi.fn>;
    findConfusableGrouping: ReturnType<typeof vi.fn>;
  };
  let provider: StudyQueueCandidateProvider;

  const words: StudyWordRow[] = [
    { id: "w_1", simplified: "你好", pinyin: "nǐ hǎo", meaning: "hello", hskLevel: 1 },
    { id: "w_2", simplified: "好", pinyin: null, meaning: null, hskLevel: 2 },
  ];
  const characters: StudyCharacterRow[] = [
    {
      id: "ch_1",
      glyph: "你",
      definition: "you",
      hskLevel: 1,
      readings: [{ pinyin: "nǐ" }],
    },
    { id: "ch_2", glyph: "好", definition: null, hskLevel: 1, readings: "not-an-array" },
  ];
  const grammar: StudyGrammarRow[] = [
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
  ];

  const CONTEXT = {
    identity: { userId: "user-1" },
    phase1Passed: false,
  };

  beforeEach(() => {
    repository = {
      findHsk12Words: vi.fn().mockResolvedValue(words),
      findWritingCharacters: vi.fn().mockResolvedValue(characters),
      findHsk12GrammarPatterns: vi.fn().mockResolvedValue(grammar),
      findLearnerSrsRows: vi.fn().mockResolvedValue([] as StudySrsRow[]),
      findConfusableGrouping: vi.fn().mockResolvedValue(EMPTY_GROUPING),
    };
    provider = new StudyQueueCandidateProvider(repository as never);
  });

  it("maps HSK 1–2 words into listening/speaking and reading/recognition candidates", async () => {
    const pools = await provider.loadCandidates(CONTEXT);

    expect(repository.findHsk12Words).toHaveBeenCalledWith();
    expect(repository.findWritingCharacters).toHaveBeenCalledWith();
    expect(repository.findLearnerSrsRows).toHaveBeenCalledWith("user-1");
    // F8: the confusable read is scoped to the unique Hanzi glyphs of the
    // HSK 1–2 word pool (你好 + 好 → 你, 好).
    expect(repository.findConfusableGrouping).toHaveBeenCalledWith(["你", "好"]);

    // No mastered audio_spoken rows → each word gets an audio_intro beginner
    // drill plus the always-eligible production prompt.
    expect(pools.listening_speaking).toEqual([
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "audio_spoken",
        hskLevel: 1,
        kind: "audio_intro",
        front: "你好",
        back: "nǐ hǎo — hello",
        pinyin: "nǐ hǎo",
        meaning: "hello",
      },
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "audio_spoken",
        hskLevel: 1,
        kind: "word_production",
        front: "hello",
        back: "你好 — nǐ hǎo",
        pinyin: "nǐ hǎo",
        meaning: "hello",
      },
      {
        itemType: "word",
        itemId: "w_2",
        skillDimension: "audio_spoken",
        hskLevel: 2,
        kind: "audio_intro",
        front: "好",
        back: "",
        pinyin: null,
        meaning: null,
      },
      {
        itemType: "word",
        itemId: "w_2",
        skillDimension: "audio_spoken",
        hskLevel: 2,
        kind: "word_production",
        front: "好",
        back: "好",
        pinyin: null,
        meaning: null,
      },
    ]);

    expect(pools.reading_recognition).toEqual([
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "digital_recognition",
        hskLevel: 1,
        kind: "word_recognition",
        front: "你好",
        back: "nǐ hǎo — hello",
        pinyin: "nǐ hǎo",
        meaning: "hello",
      },
      {
        itemType: "word",
        itemId: "w_2",
        skillDimension: "digital_recognition",
        hskLevel: 2,
        kind: "word_recognition",
        front: "好",
        back: "",
        pinyin: null,
        meaning: null,
      },
    ]);
  });

  it("maps HSK 1–2 characters into writing candidates and tolerates bad readings", async () => {
    const pools = await provider.loadCandidates(CONTEXT);

    expect(pools.writing).toEqual([
      {
        itemType: "character",
        itemId: "ch_1",
        skillDimension: "handwriting",
        hskLevel: 1,
        kind: "writing_subset_character",
        front: "你",
        back: "you — nǐ",
        pinyin: "nǐ",
        meaning: "you",
      },
      {
        itemType: "character",
        itemId: "ch_2",
        skillDimension: "handwriting",
        hskLevel: 1,
        kind: "writing_subset_character",
        front: "好",
        back: "",
        pinyin: null,
        meaning: null,
      },
    ]);
  });

  it("keeps every HSK 1–2 word id reachable in the reading and listening pools (AC3)", async () => {
    const manyWords: StudyWordRow[] = Array.from({ length: 60 }, (_, index) => ({
      id: `w_${index + 1}`,
      simplified: `词${index + 1}`,
      pinyin: null,
      meaning: null,
      hskLevel: index % 2 === 0 ? 1 : 2,
    }));
    // A word with no hint values at all (non-anchor, null ranks) must still be included.
    manyWords.push({
      id: "w_unranked",
      simplified: null,
      pinyin: null,
      meaning: null,
      hskLevel: 2,
    });
    repository.findHsk12Words.mockResolvedValue(manyWords);

    const pools = await provider.loadCandidates(CONTEXT);

    const expectedIds = manyWords.map((word) => word.id);
    expect(pools.reading_recognition.map((candidate) => candidate.itemId)).toEqual(expectedIds);
    const listeningIds = pools.listening_speaking.map((candidate) => candidate.itemId);
    expect(new Set(listeningIds)).toEqual(new Set(expectedIds));
    expect(new Set(pools.reading_recognition.map((c) => c.itemId)).size).toBe(expectedIds.length);
  });

  it("dedupes multi-level tagged words by wordId at the provider seam", async () => {
    repository.findHsk12Words.mockResolvedValue([
      words[0],
      words[0],
      { ...words[0], hskLevel: 2 },
      words[1],
    ]);

    const pools = await provider.loadCandidates(CONTEXT);

    expect(pools.reading_recognition.map((candidate) => candidate.itemId)).toEqual(["w_1", "w_2"]);
    expect(new Set(pools.listening_speaking.map((candidate) => candidate.itemId))).toEqual(
      new Set(["w_1", "w_2"]),
    );
    expect(pools.listening_speaking.filter((c) => c.kind === "word_production")).toHaveLength(2);
  });

  it("orders unstudied recognition words first and treats a null-dimension row as unstudied", async () => {
    const orderedWords: StudyWordRow[] = [
      { id: "w_studied", simplified: "学", pinyin: null, meaning: null, hskLevel: 1 },
      { id: "w_legacy", simplified: "旧", pinyin: null, meaning: null, hskLevel: 1 },
      { id: "w_new", simplified: "新", pinyin: null, meaning: null, hskLevel: 2 },
    ];
    repository.findHsk12Words.mockResolvedValue(orderedWords);
    repository.findLearnerSrsRows.mockResolvedValue([
      {
        itemType: "word",
        itemId: "w_studied",
        skillDimension: "digital_recognition",
        studyCount: 2,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
      },
      {
        // Legacy row: null dimension is NOT a digital_recognition study record.
        itemType: "word",
        itemId: "w_legacy",
        skillDimension: null,
        studyCount: 5,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
      },
    ]);

    const pools = await provider.loadCandidates(CONTEXT);

    expect(pools.reading_recognition.map((candidate) => candidate.itemId)).toEqual([
      "w_legacy",
      "w_new",
      "w_studied",
    ]);
  });

  it("does not load grammar patterns before Phase 1 has passed", async () => {
    const pools = await provider.loadCandidates({ ...CONTEXT, phase1Passed: false });

    expect(repository.findHsk12GrammarPatterns).not.toHaveBeenCalled();
    expect(pools.reading_recognition.some((candidate) => candidate.itemType === "grammar")).toBe(
      false,
    );
  });

  it("adds ordered HSK 1–2 grammar patterns to the reading pool after Phase 1 passes", async () => {
    const pools = await provider.loadCandidates({ ...CONTEXT, phase1Passed: true });

    expect(repository.findHsk12GrammarPatterns).toHaveBeenCalledWith();
    expect(pools.reading_recognition.filter((c) => c.itemType === "grammar")).toEqual([
      {
        itemType: "grammar",
        itemId: "gr_0001",
        skillDimension: null,
        hskLevel: 1,
        kind: "grammar_pattern",
        front: "是 (shì) copula",
        back: "A + 是 + B — identity",
      },
      {
        itemType: "grammar",
        itemId: "gr_0009",
        skillDimension: null,
        hskLevel: 2,
        kind: "grammar_pattern",
        front: "了 (le) completion",
        back: "V + 了 — completed action",
      },
    ]);
    expect(pools.writing).toHaveLength(2);
  });

  it("excludes mastered audio_spoken items from audio_intro but keeps production eligible (PS-02, AC10)", async () => {
    repository.findLearnerSrsRows.mockResolvedValue([
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "audio_spoken",
        studyCount: 4,
        stabilityDays: 21,
        productionSuccessCount: 3,
        productionSessionCount: 2,
      },
    ]);

    const pools = await provider.loadCandidates(CONTEXT);

    const listening = pools.listening_speaking;
    const w1 = listening.filter((candidate) => candidate.itemId === "w_1");
    const w2 = listening.filter((candidate) => candidate.itemId === "w_2");

    // Mastered item: no beginner audio drill, production prompt still eligible.
    expect(w1.some((candidate) => candidate.kind === "audio_intro")).toBe(false);
    expect(w1.some((candidate) => candidate.kind === "word_production")).toBe(true);

    // Non-mastered item is unaffected.
    expect(w2.some((candidate) => candidate.kind === "audio_intro")).toBe(true);
    expect(w2.some((candidate) => candidate.kind === "word_production")).toBe(true);
  });

  it("carryover keeps the audio_spoken row unchanged (41-6), so a mastered row carried from the bridge is suppressed from audio_intro (PS-02, AC11)", async () => {
    // Carried row: the same audio_spoken SRS shape the bridge hands over, mastered
    // under the shared isMastered predicate (no new rule introduced here).
    repository.findLearnerSrsRows.mockResolvedValue([
      {
        itemType: "word",
        itemId: "w_1",
        skillDimension: "audio_spoken",
        studyCount: 4,
        stabilityDays: 21,
        productionSuccessCount: 3,
        productionSessionCount: 2,
      },
    ]);

    const pools = await provider.loadCandidates(CONTEXT);

    // Assertion (b): the mastered carried word has no audio_intro candidate.
    const carriedAudioIntro = pools.listening_speaking.filter(
      (candidate) => candidate.itemId === "w_1" && candidate.kind === "audio_intro",
    );
    expect(carriedAudioIntro).toHaveLength(0);

    // Assertion (c): control case. An unmastered audio_spoken word for the same
    // learner still yields audio_intro, so the suppression cannot pass vacuously.
    const controlAudioIntro = pools.listening_speaking.filter(
      (candidate) => candidate.itemId === "w_2" && candidate.kind === "audio_intro",
    );
    expect(controlAudioIntro).toHaveLength(1);
  });

  it("treats non-mastered and non-audio_spoken rows as not mastered (PS-02, AC10)", async () => {
    repository.findLearnerSrsRows.mockResolvedValue([
      {
        // Just below every mastery threshold.
        itemType: "word",
        itemId: "w_1",
        skillDimension: "audio_spoken",
        studyCount: 4,
        stabilityDays: 20.99,
        productionSuccessCount: 3,
        productionSessionCount: 2,
      },
      {
        // High evidence on another dimension never suppresses beginner audio.
        itemType: "word",
        itemId: "w_2",
        skillDimension: "digital_recognition",
        studyCount: 10,
        stabilityDays: 40,
        productionSuccessCount: 5,
        productionSessionCount: 5,
      },
    ]);

    const pools = await provider.loadCandidates(CONTEXT);

    for (const wordId of ["w_1", "w_2"]) {
      expect(
        pools.listening_speaking.some(
          (candidate) => candidate.itemId === wordId && candidate.kind === "audio_intro",
        ),
        `${wordId} keeps audio_intro`,
      ).toBe(true);
      expect(
        pools.listening_speaking.some(
          (candidate) => candidate.itemId === wordId && candidate.kind === "word_production",
        ),
        `${wordId} keeps word_production`,
      ).toBe(true);
    }
  });

  it("annotates reading recognition candidates with confusable group keys (A28(2))", async () => {
    repository.findHsk12Words.mockResolvedValue([
      { id: "w_cluster", simplified: "好", pinyin: null, meaning: null, hskLevel: 1 },
      { id: "w_homophone", simplified: "你", pinyin: null, meaning: null, hskLevel: 1 },
      { id: "w_plain", simplified: "学校", pinyin: null, meaning: null, hskLevel: 1 },
    ]);
    repository.findConfusableGrouping.mockResolvedValue({
      phoneticClusterByGlyph: { 好: "pc_0009" },
      homophoneGroupByGlyph: { 你: "ni:3" },
    });

    const pools = await provider.loadCandidates(CONTEXT);

    expect(pools.reading_recognition.map((candidate) => candidate.interleaveGroup)).toEqual([
      "phonetic:pc_0009",
      "homophone:ni:3",
      undefined,
    ]);
    // Only the reading/recognition block carries the group key.
    expect(
      pools.listening_speaking.every((candidate) => candidate.interleaveGroup === undefined),
    ).toBe(true);
  });

  it("prefers phonetic clusters over homophones and uses leftmost glyphs first", () => {
    const grouping: StudyConfusableGrouping = {
      phoneticClusterByGlyph: { 清: "pc_0001" },
      homophoneGroupByGlyph: { 你: "ni:3", 好: "hao:3" },
    };

    expect(
      confusableGroupForWord(
        { id: "w_1", simplified: "你好", pinyin: null, meaning: null, hskLevel: 1 },
        grouping,
      ),
    ).toBe("homophone:ni:3");
    expect(
      confusableGroupForWord(
        { id: "w_2", simplified: "清楚", pinyin: null, meaning: null, hskLevel: 1 },
        grouping,
      ),
    ).toBe("phonetic:pc_0001");
    expect(
      confusableGroupForWord(
        { id: "w_3", simplified: "学校", pinyin: null, meaning: null, hskLevel: 1 },
        grouping,
      ),
    ).toBeUndefined();
  });

  it("scopes the confusable grouping read to Hanzi word glyphs only (F8)", async () => {
    repository.findHsk12Words.mockResolvedValue([
      { id: "w_1", simplified: "你好1", pinyin: null, meaning: null, hskLevel: 1 },
      { id: "w_2", simplified: "好", pinyin: null, meaning: null, hskLevel: 1 },
    ]);

    await provider.loadCandidates(CONTEXT);

    expect(repository.findConfusableGrouping).toHaveBeenCalledWith(["你", "好"]);
  });

  it("degrades cleanly with empty pools and no grammar", async () => {
    repository.findHsk12Words.mockResolvedValue([]);
    repository.findWritingCharacters.mockResolvedValue([]);
    repository.findHsk12GrammarPatterns.mockResolvedValue([]);

    const pools = await provider.loadCandidates({ ...CONTEXT, phase1Passed: true });

    expect(pools).toEqual({ listening_speaking: [], reading_recognition: [], writing: [] });
    expect(repository.findConfusableGrouping).toHaveBeenCalledWith([]);
  });
});
