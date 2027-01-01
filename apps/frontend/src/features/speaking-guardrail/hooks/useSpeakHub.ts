/**
 * @file hooks/useSpeakHub.ts
 * @description State of the speaking hub (Epic 56 Story 56-4): the week's minutes, which body to show, the two sheets
 *   and the "Saved" line. Arriving from Done, the log sheet is open for the finished prompt until it is saved or closed
 *   (56-5). Mount it only once the sign-in state is known: `useLogSpeaking` then replays this user's
 *   queued logs and heard/said marks, and the week is read again after a log replay and when the device comes back
 *   online.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAKING_PHRASE_PROMPTS, SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";
import { useOnlineStatus } from "features/audio-first";
import { speakHubView } from "../utils/speakHubView";
import { useLogSpeaking } from "./useLogSpeaking";
import { useSpeakingStatus } from "./useSpeakingStatus";
import { useSpeakingWords } from "./useSpeakingWords";

export function useSpeakHub({
  isGuest,
  userId,
  donePromptId = null,
}: {
  isGuest: boolean;
  userId: string | null;
  /** The prompt finished with Done just before arriving. */
  donePromptId?: string | null;
}) {
  const online = useOnlineStatus();
  const { status, isLoading, hasError, guestWeekMinutes, refresh } = useSpeakingStatus({
    isGuest,
  });
  const { log, isSubmitting, pendingCount } = useLogSpeaking({ isGuest, userId });
  // The hub marks nothing; it only replays the marks the prompt screen could not send.
  useSpeakingWords({ isGuest, userId });
  const [donePrompt, setDonePrompt] = useState(
    () => SPEAKING_PHRASE_PROMPTS.find((prompt) => prompt.id === donePromptId) ?? null,
  );
  const [logOpen, setLogOpen] = useState(donePrompt !== null);
  const [tutorsOpen, setTutorsOpen] = useState(false);
  const [savedMinutes, setSavedMinutes] = useState<number | null>(null);

  const wasOnline = useRef(online);
  useEffect(() => {
    if (online && !wasOnline.current) void refresh();
    wasOnline.current = online;
  }, [online, refresh]);

  const wasPending = useRef(pendingCount);
  useEffect(() => {
    if (pendingCount < wasPending.current) void refresh();
    wasPending.current = pendingCount;
  }, [pendingCount, refresh]);

  const closeLog = useCallback(() => {
    setLogOpen(false);
    setDonePrompt(null);
  }, []);

  const onSaved = useCallback(
    (minutes: number) => {
      closeLog();
      setSavedMinutes(minutes);
      void refresh();
    },
    [closeLog, refresh],
  );

  return {
    view: speakHubView({ isGuest, hasStatus: status !== null, isLoading, hasError, online }),
    // A guest with nothing logged this week has no number to show.
    weekMinutes: isGuest ? guestWeekMinutes || null : (status?.weekMinutes ?? null),
    targetMinutes: status?.targetMinutes ?? SPEAKING_TARGET_FLOOR_MINUTES,
    savedMinutes,
    retry: refresh,
    log,
    isSubmitting,
    onSaved,
    donePrompt,
    logOpen,
    openLog: () => setLogOpen(true),
    closeLog,
    tutorsOpen,
    openTutors: () => setTutorsOpen(true),
    closeTutors: () => setTutorsOpen(false),
  };
}
