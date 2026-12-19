/**
 * @file stores/pendingLogQueue.ts
 * @description `localStorage` queue of speaking logs that have not reached the
 * server (Epic 37 Story 37-4). Entries are keyed by `clientLogId`; replay is
 * idempotent because the server dedupes on that id, so a replayed duplicate
 * counts as success and leaves the queue.
 */
import type { SpeakingLogRequest, SpeakingLogResponse } from "../types";

export const PENDING_LOG_STORAGE_KEY = "speakingGuardrail.pendingLogs";

function read(): SpeakingLogRequest[] {
  try {
    const raw = localStorage.getItem(PENDING_LOG_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SpeakingLogRequest[]) : [];
  } catch {
    return [];
  }
}

function write(entries: SpeakingLogRequest[]): void {
  try {
    localStorage.setItem(PENDING_LOG_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the entry is lost, never thrown into the UI.
  }
}

/** Add an entry; one entry per `clientLogId`. */
export function enqueuePendingLog(entry: SpeakingLogRequest): void {
  const entries = read();
  if (entries.some((e) => e.clientLogId === entry.clientLogId)) return;
  write([...entries, entry]);
}

export function listPendingLogs(): SpeakingLogRequest[] {
  return read();
}

export function removePendingLog(clientLogId: string): void {
  write(read().filter((e) => e.clientLogId !== clientLogId));
}

/**
 * Replay every queued entry through `send`. A resolved send (including a
 * `replayed: true` duplicate) removes the entry; a rejected send keeps it for
 * the next flush. Returns the number of entries still pending.
 */
export async function flushPendingLogs(
  send: (entry: SpeakingLogRequest) => Promise<SpeakingLogResponse>,
): Promise<number> {
  for (const entry of read()) {
    try {
      await send(entry);
      removePendingLog(entry.clientLogId);
    } catch {
      // Keep the entry; the next online event or mount retries it.
    }
  }
  return read().length;
}
