/**
 * @file features/audio-first/hooks/useResponseWindow.ts
 * @description Whole-second answer-window countdown (Epic 38 / Story 38-7).
 *
 * The window holds at full while audio plays (`holding`), freezes while audio
 * is unavailable (`paused`), and latches `expired` at zero: expiry never
 * auto-advances, it only calls `onExpire` once so the host can reveal the
 * answer. No animation; the host renders the seconds as text.
 */
import { useEffect, useRef, useState } from "react";
import type { ResponseWindowState } from "../types";

export type UseResponseWindowOptions = {
  windowMs: number;
  /** False stops the clock (answered, or the cue is hidden). */
  enabled?: boolean;
  /** Audio is playing or loading: the window stays full until it ends. */
  holding?: boolean;
  /** Audio failed or is blocked: the clock freezes. */
  paused?: boolean;
  onExpire?: () => void;
};

export type UseResponseWindowReturn = {
  state: ResponseWindowState;
  remainingSeconds: number;
};

export function useResponseWindow({
  windowMs,
  enabled = true,
  holding = false,
  paused = false,
  onExpire,
}: UseResponseWindowOptions): UseResponseWindowReturn {
  const totalSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const [remainingSeconds, setRemainingSeconds] = useState(totalSeconds);
  const expired = remainingSeconds === 0;
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (holding && !expired) setRemainingSeconds(totalSeconds);
  }, [holding, expired, totalSeconds]);

  useEffect(() => {
    if (!enabled || holding || paused || expired) return undefined;
    const id = setInterval(() => setRemainingSeconds((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [enabled, holding, paused, expired]);

  useEffect(() => {
    if (expired) onExpireRef.current?.();
  }, [expired]);

  const state: ResponseWindowState = expired
    ? "expired"
    : paused
      ? "paused"
      : holding
        ? "replaying"
        : "counting";
  return { state, remainingSeconds };
}
