/**
 * @file features/first-visit/hooks/useGuestSampleDone.ts
 * @description Whether this device has a finished guest sample (Epic 52 / Story 52-5). Read once at mount, so a sample
 *   finished on this screen does not move the screen away while its summary shows.
 */
import { useState } from "react";
import { readGuestSample } from "../services/guestSampleStorage";

export function useGuestSampleDone(): boolean {
  const [done] = useState(() => readGuestSample() !== null);
  return done;
}
