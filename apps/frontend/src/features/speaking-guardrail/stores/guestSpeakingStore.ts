/**
 * @file stores/guestSpeakingStore.ts
 * @description Session-local speaking minutes for guests (Epic 37 Story 37-4,
 * AC3). Backed by `sessionStorage` only: a guest log never touches the network
 * and disappears with the tab session.
 */
import type { SpeakingLogRequest } from "../types";

export const GUEST_SPEAKING_STORAGE_KEY = "speakingGuardrail.guestLogs";

function read(): SpeakingLogRequest[] {
  try {
    const raw = sessionStorage.getItem(GUEST_SPEAKING_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SpeakingLogRequest[]) : [];
  } catch {
    return [];
  }
}

function write(entries: SpeakingLogRequest[]): void {
  try {
    sessionStorage.setItem(GUEST_SPEAKING_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage unavailable: the guest log is best-effort and stays in-memory-less.
  }
}

/** Record a guest session; a repeated `clientLogId` is ignored. No network call. */
export function addGuestSpeakingLog(entry: SpeakingLogRequest): void {
  const entries = read();
  if (entries.some((e) => e.clientLogId === entry.clientLogId)) return;
  write([...entries, entry]);
}

export function getGuestSpeakingLogs(): SpeakingLogRequest[] {
  return read();
}

/** Total guest minutes logged in this browser session. */
export function getGuestWeekMinutes(): number {
  return read().reduce((sum, e) => sum + e.durationMinutes, 0);
}

export function clearGuestSpeakingLogs(): void {
  try {
    sessionStorage.removeItem(GUEST_SPEAKING_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
