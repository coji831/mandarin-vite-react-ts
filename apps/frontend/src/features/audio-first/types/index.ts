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

/**
 * The learner's server-held track as an audio-first surface may act on it (Epic 48).
 * `standard` and `fast_casual` are confirmed by the gate read; `unknown` covers a failed read, a
 * missing gate and an unrecognised track, and never resolves to either confirmed track.
 */
export type AudioFirstTrackStatus = "loading" | "standard" | "fast_casual" | "unknown";

/** Track read returned by `useAudioFirstTrack`. `isFastCasual` and `isLoading` mirror `status`. */
export interface AudioFirstTrackState {
  status: AudioFirstTrackStatus;
  isFastCasual: boolean;
  isLoading: boolean;
  /** Re-runs the track read (used by the neutral error's retry action). */
  refetch: () => void;
}
