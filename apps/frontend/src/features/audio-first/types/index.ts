/**
 * @file features/audio-first/types/index.ts
 * @description Types for the audio-first answer window (Epic 38 / Story 38-7).
 */

/** Closed window vocabulary: counting down, held by playback, held by failure, or over. */
export type ResponseWindowState = "counting" | "replaying" | "paused" | "expired";

/** Per-item window settings; server values win, the Epic 38 constant is the fallback. */
export type ResponseWindowConfig = {
  windowMs: number;
  replayAllowed: boolean;
};

/** Closed state set of the non-populated session surfaces. */
export type AudioFirstSurfaceState = "loading" | "empty" | "error";
