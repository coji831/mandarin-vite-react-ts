/**
 * @file shared/hooks/useRunAudio.ts
 * @description Audio for the run's Play buttons (Epic 51). The shared manager skips an item it cannot sound (refused or
 *   rate-limited speech request, or no browser speech to fall back on) without setting an error, so this reports it.
 */
import { useCallback, useEffect, useState } from "react";
import { useAudioItemPlayback } from "./useAudioItemPlayback";
import { getAudioManager } from "shared/audio";

export function useRunAudio() {
  const { play: playItem, isLoading } = useAudioItemPlayback();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => getAudioManager().on("skipped", () => setUnavailable(true)), []);

  const play = useCallback(
    (text: string, rate = 1) => {
      setUnavailable(false);
      // The shared manager keeps its rate, so every play states its own.
      getAudioManager().setRate(rate);
      playItem(text, { textIsChinese: true });
    },
    [playItem],
  );

  return { play, isLoading, unavailable };
}
