/**
 * @file apps/backend/tests/fast-casual-band-week.test.ts
 * @description Epic 38 / Story 38-4: the 80/20/0 claim is measured over a
 * simulated week for a generated learner, and a track switch through
 * `LearnerTrackService.setTrack` re-admits writing on the very next request.
 *
 * Real `LearnerTrackService`, `StudyQueueService` and `StudyQueueComposer`; only
 * the persistence edges (track repository, profile repository, candidate pools)
 * are in-memory, so no database is needed. The test setup is the only caller of
 * `setTrack`; nothing here writes `track` any other way.
 */
import { describe, it, expect } from "vitest";
import {
  FAST_CASUAL_BAND_BOUNDS,
  LEARNING_TRACKS,
  STUDY_SKILL_MODES,
  TRACK_SOURCES,
} from "@mandarin/shared-constants";
import type { StudySkillMode } from "@mandarin/shared-types";
import { LearnerTrackService } from "../src/modules/progression/services/LearnerTrackService.js";
import type { LearnerTrackRepository } from "../src/modules/progression/repositories/LearnerTrackRepository.js";
import { StudyQueueComposer } from "../src/modules/study/services/StudyQueueComposer.js";
import { StudyQueueService } from "../src/modules/study/services/StudyQueueService.js";
import type { StudyQueueRepository } from "../src/modules/study/repositories/StudyQueueRepository.js";
import type {
  StudyBandCandidates,
  StudyCandidate,
  StudyCandidateContext,
} from "../src/modules/study/types/index.js";

const LS = STUDY_SKILL_MODES.LISTENING_SPEAKING;
const RR = STUDY_SKILL_MODES.READING_RECOGNITION;
const WR = STUDY_SKILL_MODES.WRITING;
const WEEK_DAYS = 7;
const POOL_SIZE = 200;

/** Deterministic 32-bit PRNG (mulberry32) so the generated learner is stable. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function candidate(mode: StudySkillMode, index: number): StudyCandidate {
  if (mode === LS) {
    return {
      itemType: "word",
      itemId: `ls-${index}`,
      skillDimension: "audio_spoken",
      hskLevel: 1,
      kind: "word_production",
      front: `ls-front-${index}`,
      back: `ls-back-${index}`,
      casualSpokenRank: index + 1,
    };
  }
  if (mode === RR) {
    return {
      itemType: "word",
      itemId: `rr-${index}`,
      skillDimension: "digital_recognition",
      hskLevel: 1,
      kind: "word_recognition",
      front: `rr-front-${index}`,
      back: `rr-back-${index}`,
      casualSpokenRank: index + 1,
    };
  }
  return {
    itemType: "character",
    itemId: `ch_${index}`,
    skillDimension: "handwriting",
    hskLevel: 1,
    kind: "writing_subset_character",
    front: `w-front-${index}`,
    back: `w-back-${index}`,
  };
}

function pool(mode: StudySkillMode): StudyCandidate[] {
  return Array.from({ length: POOL_SIZE }, (_, index) => candidate(mode, index));
}

interface Harness {
  tracks: LearnerTrackService;
  queue: StudyQueueService;
  loads: StudyCandidateContext[];
}

/** Real services over in-memory persistence; the writing pool honours `includeWriting`. */
function buildHarness(): Harness {
  const stored = new Map<string, string>();
  const trackRepository = {
    findTrack: async (userId: string) => stored.get(userId) ?? null,
    setTrack: async (userId: string, track: string) => {
      const previousTrack = stored.get(userId) ?? null;
      stored.set(userId, track);
      return { changed: previousTrack !== track, track, previousTrack };
    },
  } as unknown as LearnerTrackRepository;

  const tracks = new LearnerTrackService(trackRepository);

  const studyRepository = {
    findLearnerProfile: async (identity: { userId: string }) => ({
      track: await tracks.getTrack(identity.userId),
      phase1Passed: false,
    }),
  } as unknown as StudyQueueRepository;

  const loads: StudyCandidateContext[] = [];
  const composer = new StudyQueueComposer({
    loadCandidates: async (context: StudyCandidateContext): Promise<StudyBandCandidates> => {
      loads.push(context);
      return {
        listening_speaking: pool(LS),
        reading_recognition: pool(RR),
        writing: context.includeWriting === false ? [] : pool(WR),
      };
    },
  });

  return {
    tracks,
    queue: new StudyQueueService(studyRepository, composer, { isPivotReached: async () => false }),
    loads,
  };
}

describe("Fast Casual band over a simulated week (Story 38-4, AC1)", () => {
  it("lands 75-85 / 15-25 / exactly 0 for a generated learner", async () => {
    const rng = mulberry32(0x3804c0de);
    const limits = Array.from({ length: WEEK_DAYS }, () => 20 + Math.floor(rng() * 5) * 5);
    const { tracks, queue } = buildHarness();
    const userId = "generated-learner-38-4";
    await tracks.setTrack(userId, LEARNING_TRACKS.FAST_CASUAL, TRACK_SOURCES.MANUAL);

    const week: Record<StudySkillMode, number> = { [LS]: 0, [RR]: 0, [WR]: 0 };
    for (const limit of limits) {
      const response = await queue.getQueue({ userId }, limit);

      expect(response.activeTrack).toBe(LEARNING_TRACKS.FAST_CASUAL);
      expect(response.degraded).toBe(false);
      expect(response.blocks.map((block) => block.skillMode)).toEqual([LS, RR]);
      for (const block of response.blocks) {
        for (const item of block.items) {
          expect(item.skillDimension).not.toBe("handwriting");
          expect(item.skillMode).not.toBe(WR);
        }
        week[block.skillMode] += block.items.length;
      }
    }

    const total = week[LS] + week[RR] + week[WR];
    expect(total).toBe(limits.reduce((sum, limit) => sum + limit, 0));
    // Integer comparison against the shared bounds: no float share arithmetic.
    for (const mode of [LS, RR, WR] as const) {
      const bounds = FAST_CASUAL_BAND_BOUNDS[mode];
      expect(week[mode] * 100, `${mode} week share below min`).toBeGreaterThanOrEqual(
        Math.round(bounds.min * 100) * total,
      );
      expect(week[mode] * 100, `${mode} week share above max`).toBeLessThanOrEqual(
        Math.round(bounds.max * 100) * total,
      );
    }
    expect(week[WR]).toBe(0);
  });
});

describe("Track switch to standard_hsk (Story 38-4, AC2)", () => {
  it("re-admits writing on the next request without a restart or logout", async () => {
    const { tracks, queue, loads } = buildHarness();
    const identity = { userId: "generated-learner-switch-38-4" };
    await tracks.setTrack(identity.userId, LEARNING_TRACKS.FAST_CASUAL, TRACK_SOURCES.MANUAL);

    const before = await queue.getQueue(identity, 20);
    expect(before.activeTrack).toBe(LEARNING_TRACKS.FAST_CASUAL);
    expect(before.blocks.some((block) => block.skillMode === WR)).toBe(false);
    expect(loads.at(-1)?.includeWriting).toBe(false);

    const change = await tracks.setTrack(
      identity.userId,
      LEARNING_TRACKS.STANDARD_HSK,
      TRACK_SOURCES.MANUAL,
    );
    expect(change).toEqual({
      changed: true,
      track: LEARNING_TRACKS.STANDARD_HSK,
      previousTrack: LEARNING_TRACKS.FAST_CASUAL,
    });

    // Same services, same identity: the very next request sees the new track.
    const after = await queue.getQueue(identity, 20);
    expect(after.activeTrack).toBe(LEARNING_TRACKS.STANDARD_HSK);
    const writing = after.blocks.find((block) => block.skillMode === WR);
    expect(writing?.items.length ?? 0).toBeGreaterThan(0);
    expect(writing?.items.every((item) => item.skillDimension === "handwriting")).toBe(true);
    expect(loads.at(-1)?.includeWriting).not.toBe(false);
  });
});
