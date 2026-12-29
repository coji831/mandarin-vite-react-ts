/**
 * @file features/first-visit/index.ts
 * @description Public surface of the first-visit feature (Epic 52 / Stories 52-2, 52-3 and 52-5): the start screen, its
 *   guard, the listening practice, the guest Today and sample, the carry of the sample rating into a new account
 *   (Story 52-6), and the skipped-step read that Today's notes use (Story 52-7).
 */
export { StartScreen } from "./components/StartScreen";
export { RegisteredOnlyRoute } from "./components/RegisteredOnlyRoute";
export { ListeningPractice } from "./components/ListeningPractice";
export { GuestToday } from "./components/GuestToday";
export { GuestSample } from "./components/GuestSample";
export { fetchFirstRunState, putFirstRunSkip } from "./services/firstRunService";
export { readGuestSample } from "./services/guestSampleStorage";
export { useGuestSampleCarry } from "./hooks/useGuestSampleCarry";
export type { UseGuestSampleCarryResult } from "./hooks/useGuestSampleCarry";
export type { GuestSampleRecord } from "./types";
