/**
 * @file features/first-visit/hooks/useSpokenSequence.ts
 * @description Speaks a short list of Chinese items one after another (Epic 52 / Story 52-3). Each item is one
 *   `useAudioItemPlayback().play` call with `textIsChinese`, so the audio is text to speech of that character (no
 *   pinyin resolution). The next item starts when the shared manager reports the previous one stopped after playing.
 *   Stopping clears the queue first, so the stop itself does not start the next item. No `apiClient` here: audio goes
 *   through the shared hook.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioStatus } from "shared/audio";
import { useAudioItemPlayback } from "shared/hooks";

export interface UseSpokenSequenceResult {
  /** Speak the items in order, replacing any sequence already running. */
  start: (items: readonly string[]) => void;
  /** Stop the sequence now; nothing after the current item plays. */
  stop: () => void;
  /** A sequence is running or waiting for its next item. */
  active: boolean;
  /** Audio could not play: the caller shows the unavailable notice. */
  unavailable: boolean;
}

export function useSpokenSequence(): UseSpokenSequenceResult {
  const { play, stop: stopAudio, status, error } = useAudioItemPlayback();
  const [active, setActive] = useState(false);
  const queueRef = useRef<string[]>([]);
  const previousStatus = useRef<AudioStatus>(status);

  useEffect(() => {
    const before = previousStatus.current;
    previousStatus.current = status;
    if (!active) return;
    if (status === "error") {
      queueRef.current = [];
      setActive(false);
      return;
    }
    if (before === "playing" && status === "stopped") {
      const next = queueRef.current.shift();
      if (next === undefined) {
        setActive(false);
        return;
      }
      play(next, { textIsChinese: true });
    }
  }, [status, active, play]);

  const start = useCallback(
    (items: readonly string[]) => {
      const [first, ...rest] = items;
      if (first === undefined) return;
      queueRef.current = rest;
      setActive(true);
      play(first, { textIsChinese: true });
    },
    [play],
  );

  const stop = useCallback(() => {
    queueRef.current = [];
    setActive(false);
    stopAudio();
  }, [stopAudio]);

  return {
    start,
    stop,
    active,
    unavailable: status === "error" || error !== null,
  };
}
