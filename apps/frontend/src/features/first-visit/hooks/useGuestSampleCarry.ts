/**
 * @file features/first-visit/hooks/useGuestSampleCarry.ts
 * @description State of the guest sample carry (Epic 52 / Story 52-6). `send` carries the rating for an account and reports
 *   whether it landed; `failed` starts true when a rating for `userId` is still waiting on this device, so Today shows the
 *   carry-failed notice after a failed sign-up or after a reload. `retry` resends the rating only. Services only: this hook
 *   never calls `apiClient`.
 */
import { useCallback, useState } from "react";
import {
  carryGuestSample,
  isCarryWaiting,
  resendCarryRating,
} from "../services/guestSampleCarryService";

export interface UseGuestSampleCarryResult {
  /** True when the rating for this account is still on the device after a failed send. */
  failed: boolean;
  /** True while a send is in flight. */
  sending: boolean;
  /** The first attempt after an account is created (focus once, then rating); resolves true when the rating landed. */
  send: (userId: string) => Promise<boolean>;
  /** Try again: resends the waiting rating only. */
  retry: () => Promise<boolean>;
}

export function useGuestSampleCarry(userId: string | null): UseGuestSampleCarryResult {
  const [failed, setFailed] = useState(() => userId !== null && isCarryWaiting(userId));
  const [sending, setSending] = useState(false);

  const run = useCallback(async (attempt: () => Promise<void>): Promise<boolean> => {
    setSending(true);
    try {
      await attempt();
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setSending(false);
    }
  }, []);

  const send = useCallback((id: string) => run(() => carryGuestSample(id)), [run]);

  const retry = useCallback(
    () => (userId === null ? Promise.resolve(false) : run(() => resendCarryRating(userId))),
    [run, userId],
  );

  return { failed, sending, send, retry };
}
