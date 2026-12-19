/**
 * @file hooks/useLogSpeaking.ts
 * @description Logs a speaking session (Epic 37 Story 37-4). Guests write to
 * `sessionStorage` only (no request). Authenticated logs POST through the
 * service; a failure keeps the entry in the localStorage queue, which is
 * flushed on mount and on the browser `online` event.
 */
import { useCallback, useEffect, useState } from "react";
import { postSpeakingLog } from "../services/speakingGuardrailService";
import { addGuestSpeakingLog } from "../stores/guestSpeakingStore";
import { enqueuePendingLog, flushPendingLogs, listPendingLogs } from "../stores/pendingLogQueue";
import type {
  LogSpeakingInput,
  LogSpeakingOutcome,
  SpeakingLogRequest,
  UseLogSpeakingResult,
} from "../types";

function newClientLogId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useLogSpeaking({ isGuest }: { isGuest: boolean }): UseLogSpeakingResult {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingCount, setPendingCount] = useState(() => (isGuest ? 0 : listPendingLogs().length));

  const flush = useCallback(async () => {
    if (isGuest) return;
    setPendingCount(await flushPendingLogs(postSpeakingLog));
  }, [isGuest]);

  useEffect(() => {
    if (isGuest) return undefined;
    void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [isGuest, flush]);

  const log = useCallback(
    async (input: LogSpeakingInput): Promise<LogSpeakingOutcome> => {
      const entry: SpeakingLogRequest = {
        clientLogId: input.clientLogId ?? newClientLogId(),
        sessionType: input.sessionType,
        durationMinutes: input.durationMinutes,
        completedAt: input.completedAt ?? new Date().toISOString(),
      };
      if (isGuest) {
        addGuestSpeakingLog(entry);
        return "guest";
      }
      setIsSubmitting(true);
      try {
        await postSpeakingLog(entry);
        return "saved";
      } catch {
        enqueuePendingLog(entry);
        setPendingCount(listPendingLogs().length);
        return "queued";
      } finally {
        setIsSubmitting(false);
      }
    },
    [isGuest],
  );

  return { log, isSubmitting, pendingCount, flush };
}
