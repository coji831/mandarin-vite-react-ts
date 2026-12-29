/**
 * @file features/focus/services/guestFocusStorage.ts
 * @description A guest's focus, kept in local storage (Epic 51 / Story 51-1, question 2). No request is sent. A missing
 *   or unknown value reads as `everyday`; blocked or full storage degrades to `everyday` without throwing.
 */
import type { Focus } from "@mandarin/shared-types";

export const GUEST_FOCUS_KEY = "mandarin:focus";
export const DEFAULT_FOCUS: Focus = "everyday";

export function readGuestFocus(): Focus {
  try {
    const stored = localStorage.getItem(GUEST_FOCUS_KEY);
    return stored === "hsk" ? "hsk" : DEFAULT_FOCUS;
  } catch {
    return DEFAULT_FOCUS;
  }
}

/** True when the guest chose a focus on this device (the key exists). A missing key reads as the default, not a choice. */
export function hasGuestFocus(): boolean {
  try {
    return localStorage.getItem(GUEST_FOCUS_KEY) !== null;
  } catch {
    return false;
  }
}

export function writeGuestFocus(focus: Focus): void {
  try {
    localStorage.setItem(GUEST_FOCUS_KEY, focus);
  } catch {
    // Storage can be blocked or full; the choice then lasts until the page is reloaded.
  }
}
