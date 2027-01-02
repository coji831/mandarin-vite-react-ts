/**
 * @file hooks/useTake.ts
 * @description Record and Mine of the prompt screen (Epic 56 Story 56-6), over `usePitchCapture`. The take is held in
 *   memory only: never uploaded, stored or scored, and gone on leaving the screen (the capture hook then releases the
 *   media tracks). `micBlocked` is set when the microphone permission is already denied, or when Record fails.
 */
import { useCallback, useEffect, useState } from "react";
import { usePitchCapture } from "shared/hooks";

export function useTake() {
  const [take, setTake] = useState<Blob | null>(null);
  const [denied, setDenied] = useState(false);
  const capture = usePitchCapture({ onTake: ({ audio }) => setTake(audio) });
  const { isRecording, error, start, stop, discard, play, stopPlayback } = capture;

  useEffect(() => {
    let mounted = true;
    // Where the browser cannot answer, a denied permission shows when Record fails.
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((permission) => {
        if (mounted && permission.state === "denied") setDenied(true);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stop();
      return;
    }
    setTake(null);
    void start();
  }, [isRecording, start, stop]);

  /**
   * Ends a recording before another sound starts, keeping the take up to here. A Record still waiting for the
   * microphone is dropped.
   */
  const stopRecording = useCallback(() => {
    if (isRecording) stop();
    else if (error === null) discard();
  }, [isRecording, error, stop, discard]);

  const playTake = useCallback(() => {
    if (take) play(take);
  }, [take, play]);

  /** Stops and drops any recording and take. A blocked microphone has neither, and stays blocked. */
  const reset = useCallback(() => {
    if (error === null) discard();
    setTake(null);
  }, [discard, error]);

  return {
    micBlocked: denied || error !== null,
    isRecording,
    hasTake: take !== null,
    toggleRecording,
    stopRecording,
    playTake,
    stopPlayback,
    reset,
  };
}
