/**
 * @file features/made-for-you/hooks/useMadeForYou.ts
 * @description Made-for-You lesson state machine (Epic 44 / Story 44-07).
 *
 * `build()` sends one `POST /v1/assistant/generate/content` through `madeForYouService` (never `apiClient`):
 *   - browser offline → `offline`, with no request sent;
 *   - in-flight → `loading`;
 *   - success with items → `populated`; quota and counter values come from the response only;
 *   - 409 `STUDIED_SET_EMPTY` → `empty` (no generate CTA follows);
 *   - 429 `QUOTA_EXHAUSTED` → `quota-exhausted`, with the server's message and reset time;
 *   - 422 `CONTENT_REJECTED`, 503 or any other failure → `error` (retry is the caller's `build()`).
 *
 * A guest sees the remaining count from the last response. A guest with zero remaining, or a quota exhausted state,
 * disables the submit and states the reason in text. No count or time is hardcoded.
 */
import { useCallback, useState } from "react";
import type { GeneratedContent, GeneratedItem } from "@mandarin/shared-types";
import { useAuth } from "features/auth";
import { useOnlineStatus } from "features/audio-first";
import { MADE_FOR_YOU_TARGET_COUNT } from "../constants";
import {
  QUOTA_EXHAUSTED_CODE,
  STUDIED_SET_EMPTY_CODE,
  generateMadeForYou,
  readGenerateRefusal,
} from "../services";
import type { MadeForYouStatus } from "../types";

export interface UseMadeForYouResult {
  status: MadeForYouStatus;
  items: GeneratedItem[];
  /** Guest-only Alert text: the remaining count from the server, or a sign-in prompt before any count is known. */
  guestNotice: string | null;
  /** True while the submit must not be used: loading, offline, quota exhausted, or a guest with zero remaining. */
  submitDisabled: boolean;
  /** The reason the submit is disabled, stated in text. Null when the submit is enabled. */
  submitReason: string | null;
  build: () => void;
}

/** Formats a server timestamp for display. Returns null for a value that is not a date. */
export function formatResetTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function useMadeForYou(): UseMadeForYouResult {
  const { isAuthenticated } = useAuth();
  const online = useOnlineStatus();
  const [status, setStatus] = useState<MadeForYouStatus>("idle");
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [quotaRemaining, setQuotaRemaining] = useState<number | null>(null);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);

  const build = useCallback(async () => {
    if (!online) {
      setStatus("offline");
      return;
    }
    setStatus("loading");
    try {
      const data = await generateMadeForYou({
        kind: "made_for_you",
        targetCount: MADE_FOR_YOU_TARGET_COUNT,
      });
      setContent(data.content);
      setQuotaRemaining(data.quotaRemaining);
      setResetAt(data.resetAt);
      setQuotaMessage(null);
      setStatus(data.content.items.length > 0 ? "populated" : "error");
    } catch (error) {
      const refusal = readGenerateRefusal(error);
      setContent(null);
      if (refusal.code === STUDIED_SET_EMPTY_CODE || refusal.status === 409) {
        setStatus("empty");
      } else if (refusal.code === QUOTA_EXHAUSTED_CODE || refusal.status === 429) {
        setQuotaMessage(refusal.message);
        setStatus("quota-exhausted");
      } else {
        setStatus("error");
      }
    }
  }, [online]);

  const shownStatus: MadeForYouStatus = !online && status !== "loading" ? "offline" : status;
  const isGuest = !isAuthenticated;
  const guestExhausted = isGuest && quotaRemaining === 0;
  const formattedReset = resetAt ? formatResetTime(resetAt) : null;
  const resetSentence = formattedReset ? ` Resets at ${formattedReset}.` : "";

  const guestNotice = isGuest
    ? quotaRemaining === null
      ? "Lessons are limited for guests. Sign in for more."
      : `Guest lessons left: ${quotaRemaining}.`
    : null;

  let submitReason: string | null = null;
  if (shownStatus === "offline") {
    submitReason = "You are offline. Reconnect to build a lesson.";
  } else if (shownStatus === "quota-exhausted") {
    submitReason = `${quotaMessage ?? "Lessons are used up for now."}${resetSentence}`;
  } else if (guestExhausted) {
    submitReason = `No guest lessons left.${resetSentence} Sign in for more.`;
  }

  const submitDisabled =
    shownStatus === "loading" ||
    shownStatus === "offline" ||
    shownStatus === "quota-exhausted" ||
    guestExhausted;

  return {
    status: shownStatus,
    items: content?.items ?? [],
    guestNotice,
    submitDisabled,
    submitReason,
    build,
  };
}
