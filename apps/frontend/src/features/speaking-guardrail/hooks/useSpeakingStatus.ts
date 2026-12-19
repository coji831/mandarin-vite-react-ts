/**
 * @file hooks/useSpeakingStatus.ts
 * @description Reads the weekly speaking status through the service (Epic 37
 * Story 37-4). A failed refresh keeps the last known value and never throws.
 * Guests make no request; their minutes come from the session-local store.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchSpeakingStatus } from "../services/speakingGuardrailService";
import { getGuestWeekMinutes } from "../stores/guestSpeakingStore";
import type { SpeakingStatus, UseSpeakingStatusResult } from "../types";

export function useSpeakingStatus({ isGuest }: { isGuest: boolean }): UseSpeakingStatusResult {
  const [status, setStatus] = useState<SpeakingStatus | null>(null);
  const [isLoading, setIsLoading] = useState(!isGuest);
  const [hasError, setHasError] = useState(false);

  const refresh = useCallback(async () => {
    if (isGuest) return;
    setIsLoading(true);
    try {
      setStatus(await fetchSpeakingStatus());
      setHasError(false);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [isGuest]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    status,
    isLoading: isGuest ? false : isLoading,
    hasError,
    guestWeekMinutes: isGuest ? getGuestWeekMinutes() : 0,
    refresh,
  };
}
