/**
 * @file hooks/useLogSpeaking.ts
 * @description Logs a speaking session (Epic 37 Story 37-4). Guests write to
 * `sessionStorage` only (no request). Authenticated logs POST through the
 * service; a retryable failure keeps the entry in the signed-in user's
 * localStorage queue, which is flushed on mount and on the browser `online`
 * event; the replay stops when the account changes. An expired session is
 * retryable, so the minutes are kept for after sign-in. A refusal not worth
 * retrying (400, or an admin's 403) is not queued: the outcome is `failed`.
 * A signed-in session with no user id has no queue to write to.
 * A learner whose session has expired reads as a guest to the caller; their
 * minutes still go to their own queue, sent once they sign in again.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { readSessionOwner } from "features/auth";
import { postSpeakingLog } from "../services/speakingGuardrailService";
import { addGuestSpeakingLog } from "../stores/guestSpeakingStore";
import {
  enqueuePendingLog,
  flushPendingLogs,
  isRetryableLogError,
  listPendingLogs,
} from "../stores/pendingLogQueue";
import { newClientLogId } from "../utils/clientLogId";
import type {
  LogSpeakingInput,
  LogSpeakingOutcome,
  SpeakingLogRequest,
  UseLogSpeakingResult,
} from "../types";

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

  /** The user whose queue may be replayed; null once the account changes or the screen is left. */
  const owner = useRef<string | null>(null);

  const flush = useCallback(async () => {
    if (!queueUserId) {
      setPendingCount(0);
      return;
    }
    const isCurrent = () => owner.current === queueUserId;
    const left = await flushPendingLogs(queueUserId, postSpeakingLog, isCurrent);
    if (isCurrent()) setPendingCount(left);
  }, [queueUserId]);

  useEffect(() => {
    if (!queueUserId) return undefined;
    owner.current = queueUserId;
    void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => {
      owner.current = null;
      window.removeEventListener("online", onOnline);
    };
  }, [queueUserId, flush]);

  const log = useCallback(
    async (input: LogSpeakingInput): Promise<LogSpeakingOutcome> => {
      const entry: SpeakingLogRequest = {
        clientLogId: input.clientLogId ?? newClientLogId(),
        sessionType: input.sessionType,
        durationMinutes: input.durationMinutes,
        completedAt: input.completedAt ?? new Date().toISOString(),
      };
      const expiredUserId = isGuest ? readSessionOwner() : null;
      if (expiredUserId) {
        enqueuePendingLog(expiredUserId, entry);
        setPendingCount(listPendingLogs(expiredUserId).length);
        return "queued";
      }
      if (isGuest) {
        addGuestSpeakingLog(entry);
        return "guest";
      }
      setIsSubmitting(true);
      try {
        await postSpeakingLog(entry);
        return "saved";
      } catch (error) {
        if (!queueUserId || !isRetryableLogError(error)) return "failed";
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
