/**
 * @file hooks/useAudioWindowExpiry.ts
 * @description Records the item whose audio-first answer window expired, so the host's
 * persistent live region can announce it. The cue unmounts in the same tick as the reveal,
 * so the announcement cannot live inside it.
 * Epic 38 / Story 38-7.
 */

import { useCallback, useState } from "react";

export interface UseAudioWindowExpiryResult {
  expiredItemId: string | null;
  markExpired: (itemId: string) => void;
}

export function useAudioWindowExpiry(): UseAudioWindowExpiryResult {
  const [expiredItemId, setExpiredItemId] = useState<string | null>(null);
  const markExpired = useCallback((itemId: string) => setExpiredItemId(itemId), []);
  return { expiredItemId, markExpired };
}
