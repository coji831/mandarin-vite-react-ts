import { describe, it, expect } from "vitest";
import {
  LEARNING_TRACKS,
  LEARNING_TRACK_VALUES,
  TRACK_SOURCES,
  TRACK_SOURCE_VALUES,
  isLearningTrack,
} from "../learning-tracks.js";

describe("learning tracks (Epic 27 / Story 27-3)", () => {
  it("declares exactly the two tracks, in order", () => {
    expect(LEARNING_TRACK_VALUES).toEqual(["fast_casual", "standard_hsk"]);
    expect(LEARNING_TRACKS.FAST_CASUAL).toBe("fast_casual");
    expect(LEARNING_TRACKS.STANDARD_HSK).toBe("standard_hsk");
    expect(Object.isFrozen(LEARNING_TRACKS)).toBe(true);
  });

  it("declares the Epic 30 switch sources plus the additive Epic 41 bridge source", () => {
    expect(TRACK_SOURCE_VALUES).toEqual(["goal_router", "manual", "migration", "bridge"]);
    expect(TRACK_SOURCES.GOAL_ROUTER).toBe("goal_router");
    expect(TRACK_SOURCES.BRIDGE).toBe("bridge");
  });

  it("classifies only the two tracks", () => {
    expect(isLearningTrack("fast_casual")).toBe(true);
    expect(isLearningTrack("standard_hsk")).toBe(true);
    expect(isLearningTrack(null)).toBe(false);
    expect(isLearningTrack("casual")).toBe(false);
  });
});
