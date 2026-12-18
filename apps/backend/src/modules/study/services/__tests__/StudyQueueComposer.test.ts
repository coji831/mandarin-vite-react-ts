/**
 * @file apps/backend/src/modules/study/services/__tests__/StudyQueueComposer.test.ts
 * @description Unit tests for the closed-track study queue composer (Epic 35 /
 *   Story 35-5): standard_hsk band composition, item mapping, AC5 rebalance,
 *   spill/degraded, and the fast_casual / null / guest closures (AC6).
 */
import { describe, it, expect, vi } from "vitest";
import { LEARNING_TRACKS, STUDY_BAND_BOUNDS, STUDY_SKILL_MODES } from "@mandarin/shared-constants";
import type { StudyBandCandidates, StudyCandidate } from "../../types/index.js";
import { StudyQueueComposer, studyQueueItemKey } from "../StudyQueueComposer.js";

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
});

describe("StudyQueueComposer — closed tracks (AC6)", () => {
  it("returns empty bands/blocks for fast_casual without loading candidates", async () => {
    const { provider, loadCandidates } = makeProvider(makePools(20, 20, 20));
    const composer = new StudyQueueComposer(provider);

    const response = await composer.compose({
      identity: REGISTERED,
      track: LEARNING_TRACKS.FAST_CASUAL,
      phase1Passed: true,
      limit: 20,
    });

    expect(response).toEqual({
      activeTrack: "fast_casual",
      skillWeights: EXPECTED_WEIGHTS,
      bands: [],
      blocks: [],
      degraded: false,
    });
    expect(loadCandidates).not.toHaveBeenCalled();
  });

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
