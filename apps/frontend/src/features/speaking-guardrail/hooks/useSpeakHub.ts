/**
 * @file hooks/useSpeakHub.ts
 * @description State of the speaking hub (Epic 56 Story 56-4): the week's minutes, which body to show, the two sheets
 *   and the "Saved" line. Arriving from Done, the log sheet is open for the finished prompt (56-5). The card keeps that
 *   prompt beside the "Saved" line ("Start prompt" then redoes it), and drops it when the sheet is closed unsaved;
 *   either way focus then goes to "Start prompt", as no control opened that sheet. Mount it only once the sign-in state
 *   is known: `useLogSpeaking` then replays this user's queued logs and heard/said marks, and the week is read again
 *   after a log replay and when the device comes back online.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAKING_SESSION_TYPES, SPEAKING_TARGET_FLOOR_MINUTES } from "@mandarin/shared-constants";
import { useOnlineStatus } from "features/audio-first";
import type { SpeakingSessionType } from "../types";
import { listPendingLogs } from "../stores/pendingLogQueue";
import { findPrompt } from "../utils/nextPrompt";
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
  // With nobody signed in there is no queue to look in: an expired learner's entry is still waiting.
  const isPending = useCallback(
    (clientLogId: string) =>
      userId === null || listPendingLogs(userId).some((e) => e.clientLogId === clientLogId),
    [userId],
  );
  // The hub marks nothing; it only replays the marks the prompt screen could not send.
  useSpeakingWords({ isGuest, userId });
  const [donePrompt, setDonePrompt] = useState(() => findPrompt(donePromptId) ?? null);
  /** What the open log sheet records; null while it is closed. */
  const [logging, setLogging] = useState<SpeakingSessionType | null>(
    donePrompt ? SPEAKING_SESSION_TYPES.PROMPT : null,
  );
  const startRef = useRef<HTMLAnchorElement>(null);
  const focusStart = useRef(false);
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

  const view = speakHubView({
    isGuest,
    hasStatus: status !== null,
    isLoading,
    hasError,
    online,
  });
  // `view` too: the link is not there while the week is still loading.
  useEffect(() => {
    if (logging === SPEAKING_SESSION_TYPES.PROMPT) focusStart.current = true;
    else if (focusStart.current && startRef.current) {
      focusStart.current = false;
      startRef.current.focus();
    }
  }, [logging, view]);

  /** Closed unsaved: a finished prompt gives way to the next one. */
  const closeLog = useCallback(() => {
    if (logging === SPEAKING_SESSION_TYPES.PROMPT) setDonePrompt(null);
    setLogging(null);
  }, [logging]);

  const onSaved = useCallback(
    (minutes: number) => {
      setLogging(null);
      setSavedMinutes(minutes);
      void refresh();
    },
    [refresh],
  );

  return {
    view,
    // A guest with nothing logged this week has no number to show.
    weekMinutes: isGuest ? guestWeekMinutes || null : (status?.weekMinutes ?? null),
    targetMinutes: status?.targetMinutes ?? SPEAKING_TARGET_FLOOR_MINUTES,
    savedMinutes,
    retry: refresh,
    log,
    pendingCount,
    isPending,
    isSubmitting,
    onSaved,
    donePrompt,
    logging,
    openLog: () => setLogging(SPEAKING_SESSION_TYPES.EXTERNAL),
    closeLog,
    startRef,
    tutorsOpen,
    openTutors: () => setTutorsOpen(true),
    closeTutors: () => setTutorsOpen(false),
  };
}
