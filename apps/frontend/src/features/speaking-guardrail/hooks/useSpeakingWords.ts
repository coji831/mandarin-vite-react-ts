/**
 * @file hooks/useSpeakingWords.ts
 * @description Marks a prompt's words heard or said (Epic 56 Story 56-5). Signed-in only: a guest sends nothing. A
 *   mark that fails to send joins the user's queue, which is replayed on mount and on the browser `online` event;
 *   the replay stops when the account changes.
 */
import { useCallback, useEffect } from "react";
import { postSpeakingWords } from "../services/speakingGuardrailService";
import { isRetryableLogError } from "../stores/pendingLogQueue";
import { enqueuePendingWords, flushPendingWords } from "../stores/pendingWordQueue";
import type { SpeakingWordsRequest } from "../types";

export function useSpeakingWords({ isGuest, userId }: { isGuest: boolean; userId: string | null }) {
  const queueUserId = isGuest ? null : userId;

  useEffect(() => {
    if (!queueUserId) return undefined;
    let current = true;
    const flush = () => void flushPendingWords(queueUserId, postSpeakingWords, () => current);
    flush();
    window.addEventListener("online", flush);
    return () => {
      current = false;
      window.removeEventListener("online", flush);
    };
  }, [queueUserId]);

  return useCallback(
    (mark: SpeakingWordsRequest) => {
      if (!queueUserId) return;
      postSpeakingWords(mark).catch((error: unknown) => {
        if (isRetryableLogError(error)) enqueuePendingWords(queueUserId, mark);
      });
    },
    [queueUserId],
  );
}
