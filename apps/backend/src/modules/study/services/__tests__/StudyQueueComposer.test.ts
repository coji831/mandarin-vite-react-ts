/**
 * @file apps/backend/src/modules/study/services/__tests__/StudyQueueComposer.test.ts
 * @description Unit tests for the closed-track study queue composer (Epic 35 /
 *   Story 35-5): standard_hsk band composition, item mapping, AC5 rebalance,
 *   spill/degraded, and the fast_casual / null / guest closures (AC6).
 */
import { describe, it, expect, vi } from "vitest";
import { LEARNING_TRACKS, STUDY_BAND_BOUNDS, STUDY_SKILL_MODES } from "@mandarin/shared-constants";
import type { StudyBandCandidates, StudyCandidate } from "../../types/index.js";
import {
  selectListeningBandCandidates,
  StudyQueueComposer,
  studyQueueItemKey,
} from "../StudyQueueComposer.js";
import { chunkFrameCountForBand } from "../chunk-frame-emitter.js";
import { CHUNK_FRAMES } from "../../data/chunk-frames.js";

const LS = STUDY_SKILL_MODES.LISTENING_SPEAKING;
const RR = STUDY_SKILL_MODES.READING_RECOGNITION;
const WR = STUDY_SKILL_MODES.WRITING;

const EXPECTED_WEIGHTS = {
  listening_speaking: {
    min: STUDY_BAND_BOUNDS.listening_speaking.min,
    max: STUDY_BAND_BOUNDS.listening_speaking.max,
  },
  reading_recognition: {
    min: STUDY_BAND_BOUNDS.reading_recognition.min,
    max: STUDY_BAND_BOUNDS.reading_recognition.max,
  },
  writing: {
    min: STUDY_BAND_BOUNDS.writing.min,
    max: STUDY_BAND_BOUNDS.writing.max,
  },
};

function listeningCandidate(index: number): StudyCandidate {
  return {
    itemType: "word",
    itemId: `ls-${index}`,
    skillDimension: "audio_spoken",
    hskLevel: 1,
    kind: "word_production",
    front: `ls-front-${index}`,
    back: `ls-back-${index}`,
    pinyin: "p",
    meaning: "m",
  };
}

function recognitionCandidate(index: number): StudyCandidate {
  return {
    itemType: "word",
    itemId: `rr-${index}`,
    skillDimension: "digital_recognition",
    hskLevel: 1,
    kind: "word_recognition",
    front: `rr-front-${index}`,
    back: `rr-back-${index}`,
    pinyin: "p",
    meaning: "m",
  };
}

function writingCandidate(index: number): StudyCandidate {
  return {
    itemType: "character",
    itemId: `ch_${index}`,
    skillDimension: "handwriting",
    hskLevel: 1,
    kind: "writing_subset_character",
    front: `w-front-${index}`,
    back: `w-back-${index}`,
    pinyin: "p",
    meaning: "m",
  };
}

function grammarCandidate(index: number, hskLevel: number): StudyCandidate {
  return {
    itemType: "grammar",
    itemId: `gr_${index}`,
    skillDimension: null,
    hskLevel,
    kind: "grammar_pattern",
    front: `g-front-${index}`,
    back: `g-back-${index}`,
  };
}

function makePools(ls: number, rr: number, wr: number): StudyBandCandidates {
  return {
    listening_speaking: Array.from({ length: ls }, (_, index) => listeningCandidate(index)),
    reading_recognition: Array.from({ length: rr }, (_, index) => recognitionCandidate(index)),
    writing: Array.from({ length: wr }, (_, index) => writingCandidate(index)),
  };
}

function makeProvider(pools: StudyBandCandidates) {
  const loadCandidates = vi.fn().mockResolvedValue(pools);
  return { provider: { loadCandidates }, loadCandidates };
}

const REGISTERED = { userId: "user-1" };

describe("StudyQueueComposer — standard_hsk", () => {
  it("composes the three anchored bands and blocks with mapped items", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(loadCandidates).toHaveBeenCalledWith({
      identity: REGISTERED,
      phase1Passed: false,
    });
    expect(response.activeTrack).toBe("standard_hsk");
    expect(response.degraded).toBe(false);
    expect(response.skillWeights).toEqual(EXPECTED_WEIGHTS);

    expect(response.bands).toEqual([
      { skillMode: LS, count: 9, ratio: 0.45, inBounds: true },
      { skillMode: RR, count: 9, ratio: 0.45, inBounds: true },
      { skillMode: WR, count: 2, ratio: 0.1, inBounds: true },
    ]);

    expect(response.blocks).toHaveLength(3);
    expect(response.blocks.map((block) => block.skillMode)).toEqual([LS, RR, WR]);
    expect(response.blocks.every((block) => block.lane === "review")).toBe(true);
    expect(response.blocks.map((block) => block.items.length)).toEqual([9, 9, 2]);

    const firstListening = response.blocks[0].items[0];
    expect(firstListening).toEqual({
      key: "word:ls-0:audio_spoken",
      itemType: "word",
      itemId: "ls-0",
      skillDimension: "audio_spoken",
      skillMode: LS,
      kind: "word_production",
      hskLevel: 1,
      front: "ls-front-0",
      back: "ls-back-0",
      pinyin: "p",
      meaning: "m",
    });

    const firstRecognition = response.blocks[1].items[0];
    expect(firstRecognition.key).toBe("word:rr-0:digital_recognition");
    expect(firstRecognition.skillMode).toBe(RR);
    expect(firstRecognition.kind).toBe("word_recognition");

    const firstWriting = response.blocks[2].items[0];
    expect(firstWriting.key).toBe("character:ch_0:handwriting");
    expect(firstWriting.itemType).toBe("character");
    expect(firstWriting.skillMode).toBe(WR);
    expect(firstWriting.kind).toBe("writing_subset_character");
  });

  it("builds keys without a dimension suffix when skillDimension is null", () => {
    expect(studyQueueItemKey("word", "w_1", "digital_recognition")).toBe(
      "word:w_1:digital_recognition",
    );
    expect(studyQueueItemKey("grammar", "gr_0001", null)).toBe("grammar:gr_0001");
  });

  it("rebalances a recognition-heavy pool so the queue is not 100 % recognition (AC5)", async () => {
    const { provider } = makeProvider(makePools(20, 200, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response.degraded).toBe(false);
    expect(response.bands.map((band) => band.count)).toEqual([9, 9, 2]);
    expect(response.blocks[0].items.length).toBeGreaterThan(0); // listening/speaking present
    expect(response.blocks[2].items.length).toBeGreaterThan(0); // writing present
    expect(response.blocks[1].items.length).toBeLessThan(20); // not 100 % recognition
  });

  it("spills and degrades when a band is short without throwing", async () => {
    const { provider } = makeProvider(makePools(0, 50, 50));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response.activeTrack).toBe("standard_hsk");
    expect(response.degraded).toBe(true);
    expect(response.bands.map((band) => band.count)).toEqual([0, 18, 2]);
    expect(response.bands.map((band) => band.inBounds)).toEqual([false, false, true]);
    expect(response.blocks.map((block) => block.items.length)).toEqual([0, 18, 2]);
  });

  it("degrades cleanly when every pool is empty", async () => {
    const { provider } = makeProvider(makePools(0, 0, 0));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response.degraded).toBe(true);
    expect(response.bands.map((band) => band.count)).toEqual([0, 0, 0]);
    expect(response.bands.every((band) => band.inBounds === false)).toBe(true);
    expect(response.blocks.map((block) => block.items.length)).toEqual([0, 0, 0]);
  });

  it("degrades cleanly when the writing pool is empty (no 500, partial band flagged)", async () => {
    const { provider } = makeProvider(makePools(20, 20, 0));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response.activeTrack).toBe("standard_hsk");
    expect(response.degraded).toBe(true);
    const writing = response.bands.find((band) => band.skillMode === WR);
    expect(writing).toEqual({ skillMode: WR, count: 0, ratio: 0, inBounds: false });
    expect(response.blocks.find((block) => block.skillMode === WR)?.items).toEqual([]);
    expect(
      response.bands.reduce((sum, band) => sum + band.count, 0),
      "spill fills the remaining seats from the other bands",
    ).toBe(20);
  });

  it("adds grammar patterns to the reading band only after Phase 1, in level order and capped at 1/3", async () => {
    const pools = makePools(20, 20, 20);
    pools.reading_recognition = [
      ...pools.reading_recognition,
      grammarCandidate(1, 2),
      grammarCandidate(2, 1),
      grammarCandidate(3, 1),
      grammarCandidate(4, 2),
      grammarCandidate(5, 1),
    ];
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: true,
      limit: 20,
    });

    const readingBlock = response.blocks.find((block) => block.skillMode === RR);
    const readingBand = response.bands.find((band) => band.skillMode === RR);
    expect(readingBlock?.items).toHaveLength(readingBand?.count ?? -1);

    const grammarItems = readingBlock?.items.filter((item) => item.itemType === "grammar") ?? [];
    // limit 20 → reading band 9 items → grammar cap floor(9 / 3) = 3.
    expect(grammarItems).toHaveLength(3);
    expect(grammarItems.length).toBeLessThanOrEqual(Math.floor((readingBand?.count ?? 0) / 3));

    // Stable sort by level, preserving sortOrder within a level: L1 ids 2, 3, 5.
    expect(grammarItems.map((item) => item.hskLevel)).toEqual([1, 1, 1]);
    expect(grammarItems.map((item) => item.itemId)).toEqual(["gr_2", "gr_3", "gr_5"]);
    expect(grammarItems.every((item) => item.skillDimension === null)).toBe(true);
    expect(grammarItems.every((item) => item.key === `grammar:${item.itemId}`)).toBe(true);

    // No level-2 pattern may appear before a level-1 one.
    const levels = grammarItems.map((item) => item.hskLevel ?? 0);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  it("never lets a level-2 grammar pattern precede a level-1 pattern", async () => {
    const pools = makePools(20, 20, 20);
    pools.reading_recognition = [
      ...pools.reading_recognition,
      grammarCandidate(1, 2),
      grammarCandidate(2, 1),
      grammarCandidate(3, 2),
      grammarCandidate(4, 1),
    ];
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: true,
      limit: 30,
    });

    const grammarItems =
      response.blocks
        .find((block) => block.skillMode === RR)
        ?.items.filter((item) => item.itemType === "grammar") ?? [];
    // limit 30 → reading band 13 → cap floor(13 / 3) = 4, ordered L1 then L2.
    expect(grammarItems.length).toBeLessThanOrEqual(4);
    expect(grammarItems.map((item) => item.hskLevel)).toEqual(
      [...grammarItems.map((item) => item.hskLevel ?? 0)].sort((a, b) => a - b),
    );
    expect(grammarItems.map((item) => item.hskLevel)).toEqual([1, 1, 2, 2]);
  });

  it("excludes grammar from the reading band when Phase 1 has not passed", async () => {
    const pools = makePools(20, 20, 20);
    pools.reading_recognition = [...pools.reading_recognition, grammarCandidate(1, 1)];
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const readingItems = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    expect(readingItems.some((item) => item.itemType === "grammar")).toBe(false);
    // Grammar is not reading capacity: the band stays at 9 items from words.
    expect(readingItems).toHaveLength(9);
  });
});

describe("StudyQueueComposer — chunk frames (Story 35-7, AC12)", () => {
  it("emits ~20 % chunk frames inside the listening/speaking band with the chunkFrame payload", async () => {
    const { provider } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const listeningBand = response.bands.find((band) => band.skillMode === LS);
    const listeningBlock = response.blocks.find((block) => block.skillMode === LS);
    const chunkItems = listeningBlock?.items.filter((item) => item.kind === "chunk_frame") ?? [];

    // limit 20 → listening band 9 → max(1, round(1.8)) = 2 chunk frames.
    expect(listeningBand?.count).toBe(9);
    expect(chunkItems).toHaveLength(chunkFrameCountForBand(9));
    expect(chunkItems).toHaveLength(2);
    // Chunk frames occupy seats inside the band, not on top of it.
    expect(listeningBlock?.items).toHaveLength(9);
    expect(chunkItems[0].chunkFrame).toEqual(CHUNK_FRAMES[0]);
    expect(chunkItems[0].itemType).toBe("chunk_frame");
    expect(chunkItems[0].skillMode).toBe(LS);
    expect(chunkItems.every((item) => item.chunkFrame?.frame && item.chunkFrame?.pinyin)).toBe(
      true,
    );
  });

  it("emits ≥ 1 chunk frame at band size ≥ 3 and none below (emitter threshold)", async () => {
    // limit 10 → listening band 5 → 1 chunk frame.
    const ten = new StudyQueueComposer(makeProvider(makePools(20, 20, 20)).provider);
    const tenResponse = await ten.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 10,
    });
    const tenChunks =
      tenResponse.blocks
        .find((block) => block.skillMode === LS)
        ?.items.filter((item) => item.kind === "chunk_frame") ?? [];
    expect(tenChunks).toHaveLength(1);

    // Only 2 listening candidates → band shrinks to 2 → no chunk frame.
    const tiny = new StudyQueueComposer(makeProvider(makePools(2, 50, 50)).provider);
    const tinyResponse = await tiny.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });
    const tinyListening = tinyResponse.blocks.find((block) => block.skillMode === LS);
    expect(tinyResponse.bands.find((band) => band.skillMode === LS)?.count).toBe(2);
    expect(tinyListening?.items).toHaveLength(2);
    expect(tinyListening?.items.some((item) => item.kind === "chunk_frame")).toBe(false);
  });
});

describe("StudyQueueComposer — PS-02 audio suppression (Story 35-7, AC10)", () => {
  function masteredListeningPools(): StudyBandCandidates {
    const pools = makePools(12, 20, 20);
    // Word 0 is mastered audio_spoken → only its production prompt is eligible.
    pools.listening_speaking[0] = { ...pools.listening_speaking[0], kind: "word_production" };
    // Words 1..11 are unmastered → audio_intro precedes production in the pool.
    for (let index = 1; index < 12; index += 1) {
      const production = pools.listening_speaking[index];
      pools.listening_speaking[index] = { ...production, kind: "audio_intro" };
      pools.listening_speaking.push(production);
    }
    return pools;
  }

  it("serves mastered words as production prompts and unmastered words as audio_intro", async () => {
    const { provider } = makeProvider(masteredListeningPools());
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const listening = response.blocks.find((block) => block.skillMode === LS)?.items ?? [];
    const wordItems = listening.filter((item) => item.kind !== "chunk_frame");

    // limit 20 → band 9 = 2 chunk frames + 7 words; one candidate per item key.
    expect(listening).toHaveLength(9);
    expect(wordItems).toHaveLength(7);
    expect(new Set(wordItems.map((item) => item.key)).size).toBe(wordItems.length);

    const masteredItems = wordItems.filter((item) => item.itemId === "ls-0");
    expect(masteredItems).toHaveLength(1);
    expect(masteredItems[0].kind).toBe("word_production");

    for (const item of wordItems.filter((entry) => entry.itemId !== "ls-0")) {
      expect(item.kind).toBe("audio_intro");
      expect(item.skillDimension).toBe("audio_spoken");
    }
  });

  it("never 500s when the audio_intro pool is empty (production prompts fill the band)", async () => {
    const pools = makePools(20, 20, 20); // production-only listening pool
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });
    const listening = response.blocks.find((block) => block.skillMode === LS)?.items ?? [];

    expect(listening).toHaveLength(9);
    expect(listening.some((item) => item.kind === "audio_intro")).toBe(false);
    expect(listening.filter((item) => item.kind === "word_production")).toHaveLength(7);
  });

  it("shrinks the band cleanly when the listening pool is empty", async () => {
    const { provider } = makeProvider(makePools(0, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response.degraded).toBe(true);
    expect(response.bands.find((band) => band.skillMode === LS)?.count).toBe(0);
    expect(response.blocks.find((block) => block.skillMode === LS)?.items).toEqual([]);
  });

  it("selectListeningBandCandidates is safe for zero or tiny band sizes", () => {
    const candidates = [listeningCandidate(0), listeningCandidate(1)];
    expect(selectListeningBandCandidates(candidates, 0)).toEqual([]);
    expect(selectListeningBandCandidates(candidates, 1)).toHaveLength(1);
    expect(selectListeningBandCandidates(candidates, 2)).toHaveLength(2);
    expect(selectListeningBandCandidates(candidates, 2).some((c) => c.kind === "chunk_frame")).toBe(
      false,
    );
  });
});

describe("StudyQueueComposer — confusable interleaving (Story 35-7, A28(2))", () => {
  it("interleaves a confusable group inside the reading block only, keeping blocked order", async () => {
    const pools = makePools(20, 9, 20);
    pools.reading_recognition[0] = {
      ...pools.reading_recognition[0],
      interleaveGroup: "phonetic:pc_0001",
    };
    pools.reading_recognition[1] = {
      ...pools.reading_recognition[1],
      interleaveGroup: "phonetic:pc_0001",
    };
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const readingBand = response.bands.find((band) => band.skillMode === RR);
    const reading = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    expect(readingBand?.count).toBe(9);
    expect(reading).toHaveLength(9);

    const groupIndexes = reading
      .map((item, index) => ({ item, index }))
      .filter((entry) => entry.item.interleaveGroup === "phonetic:pc_0001")
      .map((entry) => entry.index);
    expect(groupIndexes).toEqual([0, 2]);
    expect(Math.abs(groupIndexes[0] - groupIndexes[1])).toBeGreaterThan(1);

    const blockedIds = reading
      .filter((item) => item.interleaveGroup === undefined)
      .map((item) => item.itemId);
    expect(blockedIds).toEqual(["rr-2", "rr-3", "rr-4", "rr-5", "rr-6", "rr-7", "rr-8"]);
  });

  it("leaves a group of size 1 unaffected (no interleaveGroup emitted)", async () => {
    const pools = makePools(20, 9, 20);
    pools.reading_recognition[0] = {
      ...pools.reading_recognition[0],
      interleaveGroup: "phonetic:pc_0001",
    };
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const reading = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    expect(reading.map((item) => item.itemId)).toEqual([
      "rr-0",
      "rr-1",
      "rr-2",
      "rr-3",
      "rr-4",
      "rr-5",
      "rr-6",
      "rr-7",
      "rr-8",
    ]);
    expect(reading.every((item) => item.interleaveGroup === undefined)).toBe(true);
  });

  it("never interleaves across bands or sets group keys on non-reading blocks", async () => {
    const pools = makePools(20, 9, 20);
    // Same group key on three different bands — each band is counted separately.
    pools.listening_speaking[0] = {
      ...pools.listening_speaking[0],
      interleaveGroup: "phonetic:pc_0001",
    };
    pools.reading_recognition[0] = {
      ...pools.reading_recognition[0],
      interleaveGroup: "phonetic:pc_0001",
    };
    pools.writing[0] = { ...pools.writing[0], interleaveGroup: "phonetic:pc_0001" };
    const { provider } = makeProvider(pools);
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    const listening = response.blocks.find((block) => block.skillMode === LS)?.items ?? [];
    const reading = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    const writing = response.blocks.find((block) => block.skillMode === WR)?.items ?? [];

    // Reading has only one member → unaffected.
    expect(reading.map((item) => item.itemId).slice(0, 2)).toEqual(["rr-0", "rr-1"]);
    expect(reading.every((item) => item.interleaveGroup === undefined)).toBe(true);
    // Listening and writing order is untouched and carries no group key.
    expect(listening.every((item) => item.interleaveGroup === undefined)).toBe(true);
    expect(writing.every((item) => item.interleaveGroup === undefined)).toBe(true);
    expect(listening.find((item) => item.kind !== "chunk_frame")?.itemId).toBe("ls-0");
    expect(writing[0].itemId).toBe("ch_0");
  });
});

function rankedListening(index: number, rank: number | null): StudyCandidate {
  return {
    ...listeningCandidate(index),
    ...(rank !== null ? { casualSpokenRank: rank } : {}),
  };
}

function rankedRecognition(index: number, rank: number | null): StudyCandidate {
  return {
    ...recognitionCandidate(index),
    ...(rank !== null ? { casualSpokenRank: rank } : {}),
  };
}

describe("StudyQueueComposer — fast_casual (Story 38-2)", () => {
  const FAST_CASUAL_REQUEST = {
    identity: REGISTERED,
    track: LEARNING_TRACKS.FAST_CASUAL,
    phase1Passed: true,
    limit: 20,
  };

  it("composes listening_speaking + reading_recognition only with writing weights {0,0}", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(30, 30, 30));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose(FAST_CASUAL_REQUEST);

    expect(loadCandidates).toHaveBeenCalledWith({
      identity: REGISTERED,
      phase1Passed: false,
      includeWriting: false,
    });
    expect(response.activeTrack).toBe("fast_casual");
    expect(response.degraded).toBe(false);
    expect(response.skillWeights).toEqual({
      listening_speaking: { min: 0.75, max: 0.85 },
      reading_recognition: { min: 0.15, max: 0.25 },
      writing: { min: 0, max: 0 },
    });
    expect(response.blocks.map((block) => block.skillMode)).toEqual([LS, RR]);
    expect(response.bands).toEqual([
      { skillMode: LS, count: 16, ratio: 0.8, inBounds: true },
      { skillMode: RR, count: 4, ratio: 0.2, inBounds: true },
    ]);
    const items = response.blocks.flatMap((block) => block.items);
    expect(items).toHaveLength(20);
    expect(items.some((item) => item.skillDimension === "handwriting")).toBe(false);
    expect(items.some((item) => item.skillMode === WR)).toBe(false);
  });

  it("gives listening items a 5000 ms response window and replay; reading items none", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 0)).provider);

    const response = await composer.compose(FAST_CASUAL_REQUEST);

    const listening = response.blocks.find((block) => block.skillMode === LS)?.items ?? [];
    const reading = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    expect(listening.length).toBeGreaterThan(0);
    for (const item of listening) {
      expect(item.responseWindowMs).toBe(5000);
      expect(item.replayAllowed).toBe(true);
    }
    for (const item of reading) {
      expect(item).not.toHaveProperty("responseWindowMs");
      expect(item).not.toHaveProperty("replayAllowed");
    }
  });

  it("leaves standard_hsk items without the audio-first fields", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 30)).provider);

    const response = await composer.compose({
      ...FAST_CASUAL_REQUEST,
      track: LEARNING_TRACKS.STANDARD_HSK,
    });

    const items = response.blocks.flatMap((block) => block.items);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item).not.toHaveProperty("responseWindowMs");
      expect(item).not.toHaveProperty("replayAllowed");
    }
  });

  it("never emits grammar items even when the pool carries them", async () => {
    const pools = makePools(30, 30, 0);
    pools.reading_recognition = [
      grammarCandidate(1, 1),
      grammarCandidate(2, 1),
      ...pools.reading_recognition,
    ];
    const composer = new StudyQueueComposer(makeProvider(pools).provider);

    const response = await composer.compose(FAST_CASUAL_REQUEST);

    const items = response.blocks.flatMap((block) => block.items);
    expect(items.some((item) => item.itemType === "grammar")).toBe(false);
  });

  it("ranks casualSpokenRank <= 200 words ahead of lower-ranked and unranked words", async () => {
    const pools: StudyBandCandidates = {
      listening_speaking: [
        rankedListening(0, null),
        rankedListening(1, 900),
        rankedListening(2, 150),
        rankedListening(3, 3),
        rankedListening(4, 201),
        rankedListening(5, 200),
      ],
      reading_recognition: [
        rankedRecognition(0, 500),
        rankedRecognition(1, 7),
        rankedRecognition(2, null),
        rankedRecognition(3, 120),
      ],
      writing: [],
    };
    const composer = new StudyQueueComposer(makeProvider(pools).provider);

    const response = await composer.compose({ ...FAST_CASUAL_REQUEST, limit: 10 });

    const listening = response.blocks.find((block) => block.skillMode === LS)?.items ?? [];
    const reading = response.blocks.find((block) => block.skillMode === RR)?.items ?? [];
    const spoken = listening.filter((item) => item.kind !== "chunk_frame").map((i) => i.itemId);
    // Rank <= 200 first (rank asc: 3, 150, 200), then the rest in provider order.
    expect(spoken.slice(0, 3)).toEqual(["ls-3", "ls-2", "ls-5"]);
    expect(reading.map((item) => item.itemId).slice(0, 2)).toEqual(["rr-1", "rr-3"]);
  });

  it("shrinks the band on a short pool and never back-fills writing", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(3, 1, 40)).provider);

    const response = await composer.compose({ ...FAST_CASUAL_REQUEST, limit: 20 });

    expect(response.degraded).toBe(true);
    const items = response.blocks.flatMap((block) => block.items);
    expect(items.length).toBeLessThan(20);
    expect(response.blocks.map((block) => block.skillMode)).toEqual([LS, RR]);
    expect(items.some((item) => item.skillDimension === "handwriting")).toBe(false);
  });

  it("keeps a guest empty for fast_casual (no candidate load)", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({ ...FAST_CASUAL_REQUEST, identity: null });

    expect(response.activeTrack).toBeNull();
    expect(response.blocks).toEqual([]);
    expect(loadCandidates).not.toHaveBeenCalled();
  });
});

describe("StudyQueueComposer — fast_casual post-pivot profile (Story 40-2)", () => {
  const FAST_CASUAL_REQUEST = {
    identity: REGISTERED,
    track: LEARNING_TRACKS.FAST_CASUAL,
    phase1Passed: true,
    limit: 20,
  };

  it("allocates 65-70 / 30-35 / 0 with writing held at zero when pivoted", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 30)).provider);

    const response = await composer.compose({ ...FAST_CASUAL_REQUEST, pivoted: true });

    expect(response.activeTrack).toBe("fast_casual");
    expect(response.degraded).toBe(false);
    expect(response.skillWeights).toEqual({
      listening_speaking: { min: 0.65, max: 0.7 },
      reading_recognition: { min: 0.3, max: 0.35 },
      writing: { min: 0, max: 0 },
    });
    expect(response.bands).toEqual([
      { skillMode: LS, count: 14, ratio: 0.7, inBounds: true },
      { skillMode: RR, count: 6, ratio: 0.3, inBounds: true },
    ]);
    expect(response.blocks.map((block) => block.skillMode)).toEqual([LS, RR]);
    const items = response.blocks.flatMap((block) => block.items);
    expect(items).toHaveLength(20);
    expect(items.some((item) => item.skillMode === WR)).toBe(false);
    expect(items.some((item) => item.skillDimension === "handwriting")).toBe(false);
  });

  it("keeps the pre-pivot 80/20/0 composition when pivoted is false", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 30)).provider);

    const response = await composer.compose({ ...FAST_CASUAL_REQUEST, pivoted: false });

    expect(response.skillWeights).toEqual({
      listening_speaking: { min: 0.75, max: 0.85 },
      reading_recognition: { min: 0.15, max: 0.25 },
      writing: { min: 0, max: 0 },
    });
    expect(response.bands).toEqual([
      { skillMode: LS, count: 16, ratio: 0.8, inBounds: true },
      { skillMode: RR, count: 4, ratio: 0.2, inBounds: true },
    ]);
  });

  it("defaults to the pre-pivot composition when pivoted is omitted", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 30)).provider);

    const response = await composer.compose(FAST_CASUAL_REQUEST);

    expect(response.bands).toEqual([
      { skillMode: LS, count: 16, ratio: 0.8, inBounds: true },
      { skillMode: RR, count: 4, ratio: 0.2, inBounds: true },
    ]);
  });

  it("leaves a pivoted standard_hsk queue on the standard bands", async () => {
    const composer = new StudyQueueComposer(makeProvider(makePools(30, 30, 30)).provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: true,
      limit: 20,
      pivoted: true,
    });

    expect(response.activeTrack).toBe("standard_hsk");
    expect(response.skillWeights).toEqual(EXPECTED_WEIGHTS);
  });
});

describe("StudyQueueComposer — closed tracks (AC6)", () => {
  it("returns activeTrack null and empty bands/blocks when no track is chosen", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: null,
      phase1Passed: false,
      limit: 20,
    });

    expect(response).toEqual({
      activeTrack: null,
      skillWeights: EXPECTED_WEIGHTS,
      bands: [],
      blocks: [],
      degraded: false,
    });
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("closes over the two tracks — an unknown track value yields activeTrack null", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: "legacy_unknown_track",
      phase1Passed: false,
      limit: 20,
    });

    expect(response.activeTrack).toBeNull();
    expect(response.bands).toEqual([]);
    expect(response.blocks).toEqual([]);
    expect(response.degraded).toBe(false);
    expect(loadCandidates).not.toHaveBeenCalled();
  });

  it("returns activeTrack null with empty blocks for a guest with a valid gate token", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: null,
      track: LEARNING_TRACKS.STANDARD_HSK,
      phase1Passed: false,
      limit: 20,
    });

    expect(response).toEqual({
      activeTrack: null,
      skillWeights: EXPECTED_WEIGHTS,
      bands: [],
      blocks: [],
      degraded: false,
    });
    expect(loadCandidates).not.toHaveBeenCalled();
  });
});
