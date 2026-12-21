/**
 * @file apps/backend/src/modules/assistant/services/__tests__/conversation-memory.test.ts
 * @description Unit tests for assistant session memory (Epic 43 / Story 43-02, D5): key construction per owner,
 *   the TTL rule at pinned clocks (including across UTC midnight), append with trim and read order, the new
 *   session case, the in-memory expiry, and the Redis path with its in-memory fallback. Clocks are injected
 *   or pinned by ISO instant; no wall-clock time is read.
 */
import { describe, it, expect } from "vitest";
import type { Redis } from "ioredis";
import {
  CONVERSATION_MEMORY_MAX_MESSAGES,
  conversationMemoryKey,
  conversationMemoryTtlSeconds,
  conversationOwnerKey,
  type ConversationMessage,
} from "../../types/conversation-memory.js";
import {
  InMemoryConversationMemoryStore,
  RedisConversationMemoryStore,
  createConversationMemoryStore,
} from "../conversation-memory.store.js";

const GUEST_KEY = "abcdef0123456789";
const KEY = "assistant:conv:u:user-1:session-1";

function message(index: number): ConversationMessage {
  return { role: index % 2 === 0 ? "user" : "assistant", content: `m${index}` };
}

function instant(iso: string): number {
  return Date.parse(iso);
}

describe("conversationOwnerKey", () => {
  it("prefixes a registered user id with u:", () => {
    expect(conversationOwnerKey({ userId: "user-1" })).toBe("u:user-1");
  });

  it("prefixes a guest key with g:", () => {
    expect(conversationOwnerKey({ guestKey: GUEST_KEY })).toBe(`g:${GUEST_KEY}`);
  });

  it("rejects an empty identifier", () => {
    expect(() => conversationOwnerKey({ userId: " " })).toThrow(
      "Failed to build conversation memory key: userId must be non-empty",
    );
    expect(() => conversationOwnerKey({ guestKey: "" })).toThrow(
      "Failed to build conversation memory key: guestKey must be non-empty",
    );
  });
});

describe("conversationMemoryKey", () => {
  it("builds assistant:conv:<ownerKey>:<sessionId>", () => {
    expect(conversationMemoryKey({ userId: "user-1" }, "session-1")).toBe(KEY);
    expect(conversationMemoryKey({ guestKey: GUEST_KEY }, "session-1")).toBe(
      `assistant:conv:g:${GUEST_KEY}:session-1`,
    );
  });

  it("keeps a registered user and a guest with the same identifier apart", () => {
    expect(conversationMemoryKey({ userId: "x" }, "s")).not.toBe(
      conversationMemoryKey({ guestKey: "x" }, "s"),
    );
  });

  it("rejects an empty session id", () => {
    expect(() => conversationMemoryKey({ userId: "user-1" }, "  ")).toThrow(
      "Failed to build conversation memory key: sessionId must be non-empty",
    );
  });
});

describe("conversationMemoryTtlSeconds", () => {
  it("is seconds to the next UTC midnight plus 3600 mid-day", () => {
    // 12:00:00Z leaves 12 h (43200 s) to the next UTC midnight.
    expect(conversationMemoryTtlSeconds(instant("2026-12-21T12:00:00.000Z"))).toBe(43200 + 3600);
  });

  it("shrinks toward the midnight boundary", () => {
    expect(conversationMemoryTtlSeconds(instant("2026-12-21T23:59:30.000Z"))).toBe(30 + 3600);
  });

  it("rounds a sub-second remainder up", () => {
    expect(conversationMemoryTtlSeconds(instant("2026-12-21T23:59:59.500Z"))).toBe(1 + 3600);
  });

  it("restarts from a full day at the exact UTC midnight", () => {
    expect(conversationMemoryTtlSeconds(instant("2026-12-22T00:00:00.000Z"))).toBe(86400 + 3600);
  });

  it("crosses UTC midnight without a jump in the day boundary", () => {
    expect(conversationMemoryTtlSeconds(instant("2026-12-21T23:59:59.000Z"))).toBe(1 + 3600);
    expect(conversationMemoryTtlSeconds(instant("2026-12-22T00:00:01.000Z"))).toBe(86399 + 3600);
  });

  it("crosses a month and a year boundary", () => {
    expect(conversationMemoryTtlSeconds(instant("2026-12-31T23:00:00.000Z"))).toBe(3600 + 3600);
    expect(conversationMemoryTtlSeconds(instant("2027-01-01T00:00:00.000Z"))).toBe(86400 + 3600);
  });
});

describe("InMemoryConversationMemoryStore", () => {
  it("returns nothing for a new session", async () => {
    const store = new InMemoryConversationMemoryStore({ now: () => 0 });
    expect(await store.readRecent(KEY)).toEqual([]);
  });

  it("appends in order and reads oldest first", async () => {
    const store = new InMemoryConversationMemoryStore({ now: () => 0 });
    await store.append(KEY, [message(0)], 100);
    await store.append(KEY, [message(1), message(2)], 100);

    expect(await store.readRecent(KEY)).toEqual([message(0), message(1), message(2)]);
  });

  it("trims to the most recent window", async () => {
    const store = new InMemoryConversationMemoryStore({ now: () => 0 });
    const total = CONVERSATION_MEMORY_MAX_MESSAGES + 5;
    for (let index = 0; index < total; index += 1) {
      await store.append(KEY, [message(index)], 100);
    }
    const read = await store.readRecent(KEY);

    expect(read).toHaveLength(CONVERSATION_MEMORY_MAX_MESSAGES);
    expect(read[0]).toEqual(message(5));
    expect(read[read.length - 1]).toEqual(message(total - 1));
  });

  it("expires the session at its TTL", async () => {
    let nowMs = 1_000_000;
    const store = new InMemoryConversationMemoryStore({ now: () => nowMs });
    await store.append(KEY, [message(0)], 100);

    nowMs += 99_000;
    expect(await store.readRecent(KEY)).toHaveLength(1);

    nowMs += 1_000;
    expect(await store.readRecent(KEY)).toEqual([]);
  });

  it("returns copies, so a caller cannot edit the stored memory", async () => {
    const store = new InMemoryConversationMemoryStore({ now: () => 0 });
    await store.append(KEY, [message(0)], 100);
    const read = await store.readRecent(KEY);
    read[0].content = "changed";

    expect(await store.readRecent(KEY)).toEqual([message(0)]);
  });
});

interface FakeRedisState {
  lists: Map<string, string[]>;
  expires: Array<{ key: string; seconds: number }>;
}

/**
 * Minimal Redis fake for the list commands and the MULTI pipeline the store uses. `failAll` makes every
 * command reject; `commandError` makes the queued commands fail inside EXEC, as ioredis reports them.
 */
function fakeRedis(options: { failAll?: boolean; commandError?: Error } = {}): {
  redis: Redis;
  state: FakeRedisState;
} {
  const state: FakeRedisState = { lists: new Map(), expires: [] };
  const fail = (): never => {
    throw new Error("redis down");
  };
  const range = (list: string[], start: number, stop: number): string[] => {
    const from = start < 0 ? Math.max(0, list.length + start) : start;
    const to = stop < 0 ? list.length + stop + 1 : stop + 1;
    return list.slice(from, to);
  };
  const multi = () => {
    const queued: Array<() => void> = [];
    const chain = {
      rpush(key: string, ...values: string[]) {
        queued.push(() => {
          state.lists.set(key, [...(state.lists.get(key) ?? []), ...values]);
        });
        return chain;
      },
      ltrim(key: string, start: number, stop: number) {
        queued.push(() => {
          state.lists.set(key, range(state.lists.get(key) ?? [], start, stop));
        });
        return chain;
      },
      expire(key: string, seconds: number) {
        queued.push(() => {
          state.expires.push({ key, seconds });
        });
        return chain;
      },
      async exec(): Promise<Array<[Error | null, unknown]>> {
        if (options.failAll) fail();
        if (options.commandError) return [[options.commandError, null]];
        queued.forEach((run) => run());
        return queued.map(() => [null, "OK"]);
      },
    };
    return chain;
  };
  const redis = {
    multi,
    lrange: async (key: string, start: number, stop: number) => {
      if (options.failAll) fail();
      return range(state.lists.get(key) ?? [], start, stop);
    },
  };
  return { redis: redis as unknown as Redis, state };
}

describe("RedisConversationMemoryStore", () => {
  it("appends to the session list, sets the TTL, and reads back in order", async () => {
    const { redis, state } = fakeRedis();
    const store = new RedisConversationMemoryStore(redis);

    await store.append(KEY, [message(0), message(1)], 46_800);
    await store.append(KEY, [message(2)], 46_800);

    expect(await store.readRecent(KEY)).toEqual([message(0), message(1), message(2)]);
    expect(state.expires).toEqual([
      { key: KEY, seconds: 46_800 },
      { key: KEY, seconds: 46_800 },
    ]);
  });

  it("keeps only the most recent window of entries", async () => {
    const { redis } = fakeRedis();
    const store = new RedisConversationMemoryStore(redis);
    const batch = Array.from({ length: CONVERSATION_MEMORY_MAX_MESSAGES + 3 }, (_, index) =>
      message(index),
    );

    await store.append(KEY, batch, 3600);
    const read = await store.readRecent(KEY);

    expect(read).toHaveLength(CONVERSATION_MEMORY_MAX_MESSAGES);
    expect(read[0]).toEqual(message(3));
  });

  it("skips malformed entries on read", async () => {
    const { redis, state } = fakeRedis();
    state.lists.set(KEY, [
      JSON.stringify(message(0)),
      "not json",
      JSON.stringify({ role: "system", content: "x" }),
      JSON.stringify(message(1)),
    ]);
    const store = new RedisConversationMemoryStore(redis);

    expect(await store.readRecent(KEY)).toEqual([message(0), message(1)]);
  });

  it("reads an empty list for a new session", async () => {
    const { redis } = fakeRedis();
    expect(await new RedisConversationMemoryStore(redis).readRecent(KEY)).toEqual([]);
  });

  it("falls back to the in-memory store when Redis errors on read", async () => {
    const { redis } = fakeRedis({ failAll: true });
    const fallback = new InMemoryConversationMemoryStore({ now: () => 0 });
    await fallback.append(KEY, [message(0)], 100);
    const store = new RedisConversationMemoryStore(redis, fallback);

    expect(await store.readRecent(KEY)).toEqual([message(0)]);
  });

  it("falls back to the in-memory store when a queued command fails", async () => {
    const { redis } = fakeRedis({ commandError: new Error("WRONGTYPE") });
    const fallback = new InMemoryConversationMemoryStore({ now: () => 0 });
    const store = new RedisConversationMemoryStore(redis, fallback);

    await store.append(KEY, [message(0)], 100);

    expect(await fallback.readRecent(KEY)).toEqual([message(0)]);
  });

  it("does nothing for an empty append", async () => {
    const { redis, state } = fakeRedis();
    await new RedisConversationMemoryStore(redis).append(KEY, [], 100);

    expect(state.lists.size).toBe(0);
    expect(state.expires).toEqual([]);
  });
});

describe("createConversationMemoryStore", () => {
  it("uses the in-memory store when no Redis client exists", () => {
    expect(createConversationMemoryStore(null).kind).toBe("memory");
  });

  it("uses the Redis store when a client exists", () => {
    const { redis } = fakeRedis();
    expect(createConversationMemoryStore(redis).kind).toBe("redis");
  });
});
