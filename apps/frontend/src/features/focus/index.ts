/**
 * @file features/focus/index.ts
 * @description Public surface of the learner focus feature (Epic 51 / Story 51-1).
 */
export { useFocus } from "./hooks/useFocus";
export type { UseFocusResult } from "./hooks/useFocus";
export { fetchFocus, putFocus } from "./services/focusService";
export {
  readGuestFocus,
  writeGuestFocus,
  hasGuestFocus,
  GUEST_FOCUS_KEY,
} from "./services/guestFocusStorage";
