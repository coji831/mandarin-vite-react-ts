/**
 * @file apps/backend/src/modules/study/services/__tests__/StudyQueueCandidateProvider.test.ts
 * @description Unit tests for the simple candidate source (Epic 35 / Story 35-5):
 *   band mapping, skill dimensions, kinds and front/back projections.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { StudyQueueCandidateProvider } from "../StudyQueueCandidateProvider.js";

describe("StudyQueueCandidateProvider (Epic 35 / Story 35-5)", () => {
  let repository: {
    findHsk12Words: ReturnType<typeof vi.fn>;
    findWritingCharacters: ReturnType<typeof vi.fn>;
  };
  let provider: StudyQueueCandidateProvider;

  const words = [
    { id: "w_1", simplified: "你好", pinyin: "nǐ hǎo", meaning: "hello", hskLevel: 1 },
    { id: "w_2", simplified: "好", pinyin: null, meaning: null, hskLevel: 2 },
  ];
  const characters = [
    {
      id: "ch_1",
      glyph: "你",
      definition: "you",
      hskLevel: 1,
      readings: [{ pinyin: "nǐ" }],
    },
    { id: "ch_2", glyph: "好", definition: null, hskLevel: 1, readings: "not-an-array" },
  ];

  beforeEach(() => {
    repository = {
      findHsk12Words: vi.fn().mockResolvedValue(words),
      findWritingCharacters: vi.fn().mockResolvedValue(characters),
    };
    provider = new StudyQueueCandidateProvider(repository as never);
  });

  it("maps HSK 1–2 words into listening/speaking and reading/recognition candidates", async () => {
    const pools = await provider.loadCandidates({
      identity: { userId: "user-1" },
      phase1Passed: false,
    });

    expect(repository.findHsk12Words).toHaveBeenCalledWith();
    expect(repository.findWritingCharacters).toHaveBeenCalledWith();

    expect(pools.listening_speaking).toEqual([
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
    const pools = await provider.loadCandidates({
      identity: { userId: "user-1" },
      phase1Passed: false,
    });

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
});
