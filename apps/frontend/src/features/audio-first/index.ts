/**
 * @file features/audio-first/index.ts
 * @description Audio-first session feature barrel (Epic 38 / Story 38-7).
 */
export { AudioWindowCue, ResponseWindowCueView, AudioFirstStateView } from "./components";
export type {
  AudioWindowCueProps,
  ResponseWindowCueViewProps,
  AudioFirstStateViewProps,
} from "./components";
export {
  useResponseWindow,
  useOnlineStatus,
  useAudioFirstTrack,
  resolveWindowConfig,
} from "./hooks";
export type { ResponseWindowState, ResponseWindowConfig, AudioFirstSurfaceState } from "./types";
