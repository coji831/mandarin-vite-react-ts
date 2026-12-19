/**
 * @file features/audio-first/hooks/useAudioFirstTrack.ts
 * @description Whether the learner's server-held track is `fast_casual`, and the
 * per-item window config (Epic 38 / Story 38-7). Server fields on the item win;
 * the shared 5 s constant is the fallback. Guests have no track, so never match.
 */
import { FAST_CASUAL_RESPONSE_WINDOW_MS, LEARNING_TRACKS } from "@mandarin/shared-constants";
import { usePhaseGate } from "shared/hooks";
import type { ResponseWindowConfig } from "../types";

export function useAudioFirstTrack(): { isFastCasual: boolean; isLoading: boolean } {
  const { phaseGate, isLoading } = usePhaseGate();
  return { isFastCasual: phaseGate?.track === LEARNING_TRACKS.FAST_CASUAL, isLoading };
}

export function resolveWindowConfig(item?: {
  responseWindowMs?: number;
  replayAllowed?: boolean;
}): ResponseWindowConfig {
  return {
    windowMs: item?.responseWindowMs ?? FAST_CASUAL_RESPONSE_WINDOW_MS,
    replayAllowed: item?.replayAllowed ?? true,
  };
}
