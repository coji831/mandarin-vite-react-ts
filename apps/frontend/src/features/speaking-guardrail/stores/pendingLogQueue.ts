/**
 * @file stores/pendingLogQueue.ts
 * @description `localStorage` queue of speaking logs that have not reached the
 * server (Epic 37 Story 37-4). Entries are keyed by `clientLogId`; replay is
 * idempotent because the server dedupes on that id, so a replayed duplicate
 * counts as success and leaves the queue. The queue is per user (the storage key
 * carries the user id) so one account's entries never flush under another's
 * session on a shared browser. A replay the server rejects for good (a
 * non-retryable 4xx) leaves the queue; a network error, 5xx, 408, 429 or an
 * expired session stays.
 * A replay stops once its account is no longer the signed-in one.
 */
import { isAuthFailure } from "shared/api";
import type { SpeakingLogRequest, SpeakingLogResponse } from "../types";

export const PENDING_LOG_STORAGE_KEY = "speakingGuardrail.pendingLogs";

/** Storage key of one user's queue; never shared between accounts. */
export function pendingLogStorageKey(userId: string): string {
  return `${PENDING_LOG_STORAGE_KEY}.${userId}`;
}

/**
 * A failed send is worth retrying unless the server rejected it for good: any
 * 4xx other than an expired session (401, or 403 `INVALID_TOKEN`; it is sent
 * after sign-in), 408 (timeout) and 429 (rate limit). No status (network
 * error), 5xx and everything else retry.
 */
export function isRetryableLogError(error: unknown): boolean {
  if (isAuthFailure(error)) return true;
  const status =
    error && typeof error === "object" ? (error as { status?: unknown }).status : undefined;
  if (typeof status !== "number") return true;
  if (status === 408 || status === 429) return true;
  return !(status >= 400 && status < 500);
}

function read(userId: string): SpeakingLogRequest[] {
  try {
    const raw = localStorage.getItem(pendingLogStorageKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SpeakingLogRequest[]) : [];
  } catch {
    return [];
  }
}

function write(userId: string, entries: SpeakingLogRequest[]): void {
  try {
    localStorage.setItem(pendingLogStorageKey(userId), JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the entry is lost, never thrown into the UI.
  }
}

/** Add an entry to this user's queue; one entry per `clientLogId`. */
export function enqueuePendingLog(userId: string, entry: SpeakingLogRequest): void {
  const entries = read(userId);
  if (entries.some((e) => e.clientLogId === entry.clientLogId)) return;
  write(userId, [...entries, entry]);
}

export function listPendingLogs(userId: string): SpeakingLogRequest[] {
  return read(userId);
}

export function removePendingLog(userId: string, clientLogId: string): void {
  write(
    userId,
    read(userId).filter((e) => e.clientLogId !== clientLogId),
  );
}

/**
 * Replay every entry in this user's queue through `send`. A resolved send
 * (including a `replayed: true` duplicate) removes the entry, and so does a
 * non-retryable rejection; a retryable failure keeps it for the next flush.
 * `isCurrent` turns false when the account changes: nothing more is sent, and a
 * failure that arrives then keeps its entry.
 * Returns the number of entries still pending.
 */
export async function flushPendingLogs(
  userId: string,
  send: (entry: SpeakingLogRequest) => Promise<SpeakingLogResponse>,
  isCurrent: () => boolean = () => true,
): Promise<number> {
  for (const entry of read(userId)) {
    if (!isCurrent()) break;
    try {
      await send(entry);
      removePendingLog(userId, entry.clientLogId);
    } catch (error) {
      if (isCurrent() && !isRetryableLogError(error)) removePendingLog(userId, entry.clientLogId);
    }
  }
  return read(userId).length;
}
