/**
 * @file apps/backend/src/modules/assistant/types/conversation-memory.ts
 * @description Conversation memory seam for the assistant (Epic 43 / Story 43-02, D5). Session memory is a
 *   short-lived Redis list at `assistant:conv:<ownerKey>:<sessionId>`, where `ownerKey` is `u:<userId>` for a
 *   registered caller or `g:<guestKey>` for a guest. The TTL runs to the next UTC midnight plus one hour.
 *   There is no Prisma model: memory is never written to Postgres.
 */

/** Messages kept per session. The list is trimmed to the most recent entries after each append. */
export const CONVERSATION_MEMORY_MAX_MESSAGES = 20;

/** Seconds added after the next UTC midnight before a session's memory expires (D5). */
export const CONVERSATION_MEMORY_GRACE_SECONDS = 3600;

/** Who owns a conversation: a registered user id, or the server-derived guest key. */
export type ConversationOwner = { userId: string } | { guestKey: string };

/** One message in the session memory. */
export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Owner segment of the memory key: `u:<userId>` for a registered caller, `g:<guestKey>` for a guest.
 * Throws when the owner carries no usable identifier, so a memory key is never built without an owner.
 */
export function conversationOwnerKey(owner: ConversationOwner): string {
  if ("userId" in owner) {
    if (owner.userId.trim() === "") {
      throw new Error("Failed to build conversation memory key: userId must be non-empty");
    }
    return `u:${owner.userId}`;
  }
  if (owner.guestKey.trim() === "") {
    throw new Error("Failed to build conversation memory key: guestKey must be non-empty");
  }
  return `g:${owner.guestKey}`;
}

/** Redis key for one session's memory: `assistant:conv:<ownerKey>:<sessionId>` (D5). */
export function conversationMemoryKey(owner: ConversationOwner, sessionId: string): string {
  if (sessionId.trim() === "") {
    throw new Error("Failed to build conversation memory key: sessionId must be non-empty");
  }
  return `assistant:conv:${conversationOwnerKey(owner)}:${sessionId}`;
}

/**
 * Seconds from `nowMs` to the next UTC midnight, rounded up, plus the one-hour grace (D5). Computed at
 * each append so the expiry slides to the same UTC day boundary for every write that day.
 */
export function conversationMemoryTtlSeconds(nowMs: number): number {
  const now = new Date(nowMs);
  const nextUtcMidnightMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.ceil((nextUtcMidnightMs - nowMs) / 1000) + CONVERSATION_MEMORY_GRACE_SECONDS;
}

/** True when `value` is a stored conversation message with a known role and string content. */
export function isConversationMessage(value: unknown): value is ConversationMessage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string"
  );
}
