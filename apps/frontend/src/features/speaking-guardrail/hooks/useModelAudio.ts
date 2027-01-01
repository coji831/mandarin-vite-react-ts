/**
 * @file hooks/useModelAudio.ts
 * @description The Model button of the prompt screen (Epic 56 Story 56-5). Plays the sentence through the shared
 *   audio manager. "Heard" is reported when the manager says sound has `started`, once per prompt while the screen is
 *   open; a play that is skipped or blocked reports nothing and shows as failed. Leaving the screen stops it, also
 *   while it is still loading (56-6).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { getAudioManager } from "shared/audio";
import { useAudioItemPlayback } from "shared/hooks";

export function useModelAudio(onHeard: (promptId: string) => void) {
  const { play, stop: stopAudio } = useAudioItemPlayback();
  const [failed, setFailed] = useState(false);
  /** The prompt whose Model was pressed last; null once it is left. */
  const requested = useRef<string | null>(null);
  const heard = useRef(new Set<string>());

  useEffect(() => {
    const manager = getAudioManager();
    const fail = () => {
      if (requested.current !== null) setFailed(true);
    };
    const offs = [
      manager.on("started", () => {
        const promptId = requested.current;
        if (promptId === null || heard.current.has(promptId)) return;
        heard.current.add(promptId);
        onHeard(promptId);
      }),
      manager.on("skipped", fail),
      manager.on("blocked", fail),
    ];
    return () => offs.forEach((off) => off());
  }, [onHeard]);

  const playModel = useCallback(
    (promptId: string, hanzi: string) => {
      requested.current = promptId;
      setFailed(false);
      play(hanzi, { textIsChinese: true });
    },
    [play],
  );

  const stop = useCallback(() => {
    requested.current = null;
    setFailed(false);
    stopAudio();
  }, [stopAudio]);

  useEffect(() => stop, [stop]);

  return { playModel, stop, failed };
}
