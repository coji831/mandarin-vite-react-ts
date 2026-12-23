/**
 * @file features/audio-first/index.ts
 * @description Audio-first session feature barrel (Epic 38 / Story 38-7).
 */
export {
  AudioWindowCue,
  ResponseWindowCueView,
  AudioFirstStateView,
  AudioFirstHostNotes,
} from "./components";
export type {
  AudioWindowCueProps,
  ResponseWindowCueViewProps,
  AudioFirstStateViewProps,
  AudioFirstHostNotesProps,
} from "./components";
export { WINDOW_EXPIRED_ANNOUNCEMENT } from "./constants";
export {
  useResponseWindow,
  useOnlineStatus,
  useAudioFirstTrack,
  resolveWindowConfig,
} from "./hooks";
export type {
  ResponseWindowState,
  ResponseWindowConfig,
  AudioFirstSurfaceState,
  AudioFirstTrackState,
  AudioFirstTrackStatus,
} from "./types";
