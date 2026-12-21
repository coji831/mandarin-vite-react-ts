/**
 * @file apps/backend/src/modules/assistant/services/conversation-memory.store.ts
 * @description Session memory store for the assistant (Epic 43 / Story 43-02, D5). Messages are appended to the
 *   Redis list `assistant:conv:<ownerKey>:<sessionId>`, trimmed to the last
 *   `CONVERSATION_MEMORY_MAX_MESSAGES` entries, and given a TTL to the next UTC midnight plus one hour. Follows
 *   the Redis + in-memory fallback pattern of `quota-counter.store.ts`: when Redis is absent or errors at call
 *   time, the in-memory store takes over (per-instance limitation, documented).
 */

import type { Redis } from "ioredis";
import { createLogger } from "../../../shared/utils/logger.js";
import {
  CONVERSATION_MEMORY_MAX_MESSAGES,
  isConversationMessage,
  type ConversationMessage,
} from "../types/conversation-memory.js";

const logger = createLogger("ConversationMemoryStore");

/** Abstract DI token and contract for the session memory store. */
export abstract class ConversationMemoryStore {
  abstract readonly kind: "redis" | "memory";
  /** Read the session's messages, oldest first. Empty for a new or expired session. */
  abstract readRecent(key: string): Promise<ConversationMessage[]>;
  /** Append messages in order, trim to the window, and set the TTL to `ttlSeconds` from now. */
  abstract append(
    key: string,
    messages: readonly ConversationMessage[],
    ttlSeconds: number,
  ): Promise<void>;
}

function parseStoredMessages(key: string, raw: readonly string[]): ConversationMessage[] {
  const messages: ConversationMessage[] = [];
  for (const item of raw) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(item);
    } catch (error) {
      logger.warn(`Failed to parse conversation memory entry for ${key}, skipping`, error);
      continue;
    }
    if (isConversationMessage(parsed)) {
      messages.push({ role: parsed.role, content: parsed.content });
    } else {
      logger.warn(`Failed to read conversation memory entry for ${key}, skipping malformed entry`);
    }
  }
  return messages;
}

// ─── In-memory fallback ─────────────────────────────────────────────────────

interface MemorySession {
  messages: ConversationMessage[];
  expiresAtMs: number;
}

export class InMemoryConversationMemoryStore extends ConversationMemoryStore {
  readonly kind = "memory" as const;
  private readonly sessions = new Map<string, MemorySession>();
  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    super();
    this.now = options.now ?? (() => Date.now());
  }

  async readRecent(key: string): Promise<ConversationMessage[]> {
    const session = this.live(key);
    return session ? session.messages.map((message) => ({ ...message })) : [];
  }

  async append(
    key: string,
    messages: readonly ConversationMessage[],
    ttlSeconds: number,
  ): Promise<void> {
    if (messages.length === 0) return;
    const session = this.live(key) ?? { messages: [], expiresAtMs: 0 };
    session.messages.push(...messages.map((message) => ({ ...message })));
    if (session.messages.length > CONVERSATION_MEMORY_MAX_MESSAGES) {
      session.messages.splice(0, session.messages.length - CONVERSATION_MEMORY_MAX_MESSAGES);
    }
    session.expiresAtMs = this.now() + ttlSeconds * 1000;
    this.sessions.set(key, session);
  }

  private live(key: string): MemorySession | undefined {
    const session = this.sessions.get(key);
    if (!session) return undefined;
    if (session.expiresAtMs <= this.now()) {
      this.sessions.delete(key);
      return undefined;
    }
    return session;
  }
}

// ─── Redis ──────────────────────────────────────────────────────────────────

export class RedisConversationMemoryStore extends ConversationMemoryStore {
  readonly kind = "redis" as const;
  private warnedOnRedisError = false;

  constructor(
    private readonly redis: Redis,
    private readonly fallback: ConversationMemoryStore = new InMemoryConversationMemoryStore(),
  ) {
    super();
  }

  private degraded(operation: string, error: unknown): void {
    if (!this.warnedOnRedisError) {
      this.warnedOnRedisError = true;
      logger.warn(
        `Assistant conversation memory Redis ${operation} failed — degrading to in-memory store (per-instance)`,
        error,
      );
    }
  }

  async readRecent(key: string): Promise<ConversationMessage[]> {
    try {
      const raw = await this.redis.lrange(key, 0, -1);
      return parseStoredMessages(key, raw);
    } catch (error) {
      this.degraded("readRecent", error);
      return this.fallback.readRecent(key);
    }
  }

  async append(
    key: string,
    messages: readonly ConversationMessage[],
    ttlSeconds: number,
  ): Promise<void> {
    if (messages.length === 0) return;
    const values = messages.map((message) => JSON.stringify(message));
    try {
      const results = await this.redis
        .multi()
        .rpush(key, ...values)
        .ltrim(key, -CONVERSATION_MEMORY_MAX_MESSAGES, -1)
        .expire(key, ttlSeconds)
        .exec();
      if (results === null) {
        throw new Error("Failed to append conversation memory: transaction aborted");
      }
      for (const [commandError] of results) {
        if (commandError) throw commandError;
      }
    } catch (error) {
      this.degraded("append", error);
      await this.fallback.append(key, messages, ttlSeconds);
    }
  }
}

/**
 * Build the session memory store: Redis when a raw client exists, else the in-memory store (warn once;
 * per-instance limitation, documented).
 */
let warnedNoRedis = false;

export function createConversationMemoryStore(redis: Redis | null): ConversationMemoryStore {
  if (redis !== null) {
    return new RedisConversationMemoryStore(redis);
  }
  if (!warnedNoRedis) {
    warnedNoRedis = true;
    logger.warn(
      "Redis unavailable — assistant conversation memory uses the in-memory store (per-instance limitation)",
    );
  }
  return new InMemoryConversationMemoryStore();
}
