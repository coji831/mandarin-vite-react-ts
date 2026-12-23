/**
 * @file features/audio-first/hooks/useAudioFirstTrack.ts
 * @description The learner's server-held track as a tri-state (Epic 38 / Story 38-7, Epic 48 bug
 * fix), and the per-item window config. Server fields on the item win; the shared 5 s constant is
 * the fallback. Guests have no track, so never match. A failed or unrecognised read is `unknown`,
 * never `standard`: a learner is shown the Standard copy only when the gate confirms it.
 */
import { FAST_CASUAL_RESPONSE_WINDOW_MS, LEARNING_TRACKS } from "@mandarin/shared-constants";
import type { PhaseGate } from "@mandarin/shared-types";
import { usePhaseGate } from "shared/hooks";
import type { AudioFirstTrackState, AudioFirstTrackStatus, ResponseWindowConfig } from "../types";

/** Inputs to the tri-state: the gate read's outcome, nothing else. */
export interface TrackReadOutcome {
  phaseGate: PhaseGate | null;
  isLoading: boolean;
  isError: boolean;
}

/**
 * Pure tri-state resolver. Loading claims nothing; a failed read, a null gate or an unrecognised
 * track is `unknown`; only an error-free, non-null gate with a known track is confirmed.
 */
export function resolveAudioFirstTrackStatus(read: TrackReadOutcome): AudioFirstTrackStatus {
  if (read.isLoading) return "loading";
  if (read.isError || read.phaseGate === null) return "unknown";
  if (read.phaseGate.track === LEARNING_TRACKS.FAST_CASUAL) return "fast_casual";
  if (read.phaseGate.track === LEARNING_TRACKS.STANDARD_HSK) return "standard";
  return "unknown";
}

export function useAudioFirstTrack(): AudioFirstTrackState {
  const { phaseGate, isLoading, isError, refetch } = usePhaseGate();
  const status = resolveAudioFirstTrackStatus({ phaseGate, isLoading, isError });
  return {
    status,
    isFastCasual: status === "fast_casual",
    isLoading: status === "loading",
    refetch,
  };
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
