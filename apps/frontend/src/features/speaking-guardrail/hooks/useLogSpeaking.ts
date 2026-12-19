/**
 * @file hooks/useLogSpeaking.ts
 * @description Logs a speaking session (Epic 37 Story 37-4). Guests write to
 * `sessionStorage` only (no request). Authenticated logs POST through the
 * service; a retryable failure keeps the entry in the signed-in user's
 * localStorage queue, which is flushed on mount and on the browser `online`
 * event. A validation rejection (400/422) is not queued: the outcome is
 * `failed`. A signed-in session with no user id has no queue to write to.
 */
import { useCallback, useEffect, useState } from "react";
import { postSpeakingLog } from "../services/speakingGuardrailService";
import { addGuestSpeakingLog } from "../stores/guestSpeakingStore";
import {
  enqueuePendingLog,
  flushPendingLogs,
  isValidationRejection,
  listPendingLogs,
} from "../stores/pendingLogQueue";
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

export function useLogSpeaking({
  isGuest,
  userId,
}: {
  isGuest: boolean;
  userId: string | null;
}): UseLogSpeakingResult {
  // The queue belongs to one signed-in user; a guest or an unknown user has none.
  const queueUserId = isGuest ? null : userId;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingCount, setPendingCount] = useState(() =>
    queueUserId ? listPendingLogs(queueUserId).length : 0,
  );

  const flush = useCallback(async () => {
    if (!queueUserId) {
      setPendingCount(0);
      return;
    }
    setPendingCount(await flushPendingLogs(queueUserId, postSpeakingLog));
  }, [queueUserId]);

  useEffect(() => {
    if (!queueUserId) return undefined;
    void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [queueUserId, flush]);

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
      } catch (error) {
        if (!queueUserId || isValidationRejection(error)) return "failed";
        enqueuePendingLog(queueUserId, entry);
        setPendingCount(listPendingLogs(queueUserId).length);
        return "queued";
      } finally {
        setIsSubmitting(false);
      }
    },
    [isGuest, queueUserId],
  );

  return { log, isSubmitting, pendingCount, flush };
}
