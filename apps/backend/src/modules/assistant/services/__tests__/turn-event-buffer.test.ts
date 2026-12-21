/**
 * @file apps/backend/src/modules/assistant/services/__tests__/turn-event-buffer.test.ts
 * @description Unit tests for the assistant turn replay buffer (Epic 43 / Story 43-01, D3): the Redis key
 *   and 300 s TTL, the Redis read path, the in-memory expiry, and the fallback when Redis errors. The
 *   Redis client is a typed fake, and the clock is injected.
 */
import { describe, it, expect, vi } from "vitest";
import type { Redis } from "ioredis";
import {
  InMemoryTurnEventBuffer,
  RedisTurnEventBuffer,
  createTurnEventBuffer,
} from "../turn-event-buffer.js";
import { TURN_EVENTS_TTL_SECONDS, turnEventsKey } from "../../types/turns.js";
import type { TurnEventPayload } from "../../types/turns.js";

const TURN_ID = "11111111-2222-4333-8444-555555555555";

const tokenEvent: TurnEventPayload = {
  event: "token",
  data: { turnId: TURN_ID, text: "hi" },
};
const doneEvent: TurnEventPayload = {
  event: "done",
  data: { turnId: TURN_ID, usage: { inputTokens: 1, outputTokens: 1 } },
};

/** Minimal Redis fake covering the list and expiry commands the buffer uses. */
function fakeRedis(options: { failAll?: boolean } = {}): {
  redis: Redis;
  lists: Map<string, string[]>;
  expireCalls: Array<{ key: string; seconds: number }>;
} {
  const lists = new Map<string, string[]>();
  const expireCalls: Array<{ key: string; seconds: number }> = [];
  const fail = (): never => {
    throw new Error("redis down");
  };
  const redis = {
    rpush: vi.fn(async (key: string, value: string) => {
      if (options.failAll) fail();
      const list = lists.get(key) ?? [];
      list.push(value);
      lists.set(key, list);
      return list.length;
    }),
    expire: vi.fn(async (key: string, seconds: number) => {
      if (options.failAll) fail();
      expireCalls.push({ key, seconds });
      return 1;
    }),
    lrange: vi.fn(async (key: string, start: number, stop: number) => {
      if (options.failAll) fail();
      const list = lists.get(key) ?? [];
      const end = stop === -1 ? list.length : stop + 1;
      return list.slice(start, end);
    }),
  };
  return { redis: redis as unknown as Redis, lists, expireCalls };
}

describe("turnEventsKey", () => {
  it("builds the assistant:turn:<turnId>:events key", () => {
    expect(turnEventsKey(TURN_ID)).toBe(`assistant:turn:${TURN_ID}:events`);
  });
});

describe("InMemoryTurnEventBuffer", () => {
  it("returns appended events in order with 1-based sequences", async () => {
    const buffer = new InMemoryTurnEventBuffer();
    await buffer.append(TURN_ID, tokenEvent);
    await buffer.append(TURN_ID, doneEvent);

    expect(await buffer.readAll(TURN_ID)).toEqual([
      { seq: 1, payload: tokenEvent },
      { seq: 2, payload: doneEvent },
    ]);
  });

  it("returns nothing for an unknown turn", async () => {
    const buffer = new InMemoryTurnEventBuffer();
    expect(await buffer.readAll(TURN_ID)).toEqual([]);
  });

  it("expires a turn after the 300 s TTL measured from the last append", async () => {
    let clockMs = 1_000_000;
    const buffer = new InMemoryTurnEventBuffer({ now: () => clockMs });
    await buffer.append(TURN_ID, tokenEvent);

    clockMs += (TURN_EVENTS_TTL_SECONDS - 1) * 1000;
    await buffer.append(TURN_ID, doneEvent);
    clockMs += (TURN_EVENTS_TTL_SECONDS - 1) * 1000;
    expect(await buffer.readAll(TURN_ID)).toHaveLength(2);

    clockMs += 2000;
    expect(await buffer.readAll(TURN_ID)).toEqual([]);
  });
});

describe("RedisTurnEventBuffer", () => {
  it("appends to the turn list and refreshes its 300 s TTL", async () => {
    const { redis, lists, expireCalls } = fakeRedis();
    const buffer = new RedisTurnEventBuffer(redis);

    await buffer.append(TURN_ID, tokenEvent);

    expect(lists.get(turnEventsKey(TURN_ID))).toEqual([JSON.stringify(tokenEvent)]);
    expect(expireCalls).toEqual([{ key: turnEventsKey(TURN_ID), seconds: 300 }]);
  });

  it("reads the list back in order with sequences", async () => {
    const { redis } = fakeRedis();
    const buffer = new RedisTurnEventBuffer(redis);
    await buffer.append(TURN_ID, tokenEvent);
    await buffer.append(TURN_ID, doneEvent);

    expect(await buffer.readAll(TURN_ID)).toEqual([
      { seq: 1, payload: tokenEvent },
      { seq: 2, payload: doneEvent },
    ]);
  });

  it("falls back to the in-memory buffer when Redis errors", async () => {
    const { redis } = fakeRedis({ failAll: true });
    const buffer = new RedisTurnEventBuffer(redis, new InMemoryTurnEventBuffer());

    await buffer.append(TURN_ID, tokenEvent);

    expect(await buffer.readAll(TURN_ID)).toEqual([{ seq: 1, payload: tokenEvent }]);
  });
});

describe("createTurnEventBuffer", () => {
  it("uses the Redis buffer when a raw client exists", () => {
    const { redis } = fakeRedis();
    expect(createTurnEventBuffer(redis).kind).toBe("redis");
  });

  it("uses the in-memory buffer when Redis is absent", () => {
    expect(createTurnEventBuffer(null).kind).toBe("memory");
  });
});
