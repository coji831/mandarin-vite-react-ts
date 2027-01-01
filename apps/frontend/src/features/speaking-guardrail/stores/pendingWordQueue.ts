/**
 * @file stores/pendingWordQueue.ts
 * @description `localStorage` queue of heard and said marks that have not reached the server (Epic 56 Story 56-5),
 *   one queue per signed-in user and one entry per prompt and action. A replay removes an entry on success or on a
 *   rejection that is not worth retrying (the same rule as the log queue). A replay stops once its account is no
 *   longer the signed-in one.
 */
import type { SpeakingWordsRequest } from "../types";
import { isRetryableLogError } from "./pendingLogQueue";

export const PENDING_WORDS_STORAGE_KEY = "speakingGuardrail.pendingWords";

export function pendingWordStorageKey(userId: string): string {
  return `${PENDING_WORDS_STORAGE_KEY}.${userId}`;
}

function read(userId: string): SpeakingWordsRequest[] {
  try {
    const raw = localStorage.getItem(pendingWordStorageKey(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SpeakingWordsRequest[]) : [];
  } catch {
    return [];
  }
}

function write(userId: string, entries: SpeakingWordsRequest[]): void {
  try {
    localStorage.setItem(pendingWordStorageKey(userId), JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the mark is lost, never thrown into the UI.
  }
}

const same = (a: SpeakingWordsRequest, b: SpeakingWordsRequest) =>
  a.promptId === b.promptId && a.action === b.action;

export function enqueuePendingWords(userId: string, mark: SpeakingWordsRequest): void {
  const entries = read(userId);
  if (!entries.some((entry) => same(entry, mark))) write(userId, [...entries, mark]);
}

export async function flushPendingWords(
  userId: string,
  send: (mark: SpeakingWordsRequest) => Promise<void>,
  isCurrent: () => boolean = () => true,
): Promise<void> {
  const remove = (mark: SpeakingWordsRequest) =>
    write(
      userId,
      read(userId).filter((entry) => !same(entry, mark)),
    );
  for (const mark of read(userId)) {
    if (!isCurrent()) return;
    try {
      await send(mark);
      remove(mark);
    } catch (error) {
      if (isCurrent() && !isRetryableLogError(error)) remove(mark);
    }
  }
}
