/**
 * @file apps/backend/src/modules/assistant/services/turn-event-buffer.ts
 * @description Replay buffer for assistant turn events (Epic 43 / Story 43-01, D3). Events are appended
 *   to the Redis list `assistant:turn:<turnId>:events` with a 300 s TTL refreshed on each append. The
 *   stream reads the whole list and slices by sequence, so `Last-Event-ID` replays from the buffer.
 *   Follows the Redis + in-memory fallback pattern of `quota-counter.store.ts`: when Redis is absent or
 *   errors at call time, the in-memory buffer takes over (per-instance limitation, documented).
 */

import type { Redis } from "ioredis";
import { createLogger } from "../../../shared/utils/logger.js";
import {
  TURN_EVENTS_TTL_SECONDS,
  turnEventsKey,
  type StoredTurnEvent,
  type TurnEventPayload,
} from "../types/turns.js";

const logger = createLogger("TurnEventBuffer");

/** Abstract DI token and contract for the turn event replay buffer. */
export abstract class TurnEventBuffer {
  abstract readonly kind: "redis" | "memory";
  /** Append one event to the turn's buffer and refresh its TTL. */
  abstract append(turnId: string, payload: TurnEventPayload): Promise<void>;
  /** Read every stored event of a turn in order. Empty when the turn is unknown or expired. */
  abstract readAll(turnId: string): Promise<StoredTurnEvent[]>;
}

function parseStoredEvents(raw: readonly string[]): StoredTurnEvent[] {
  return raw.map((item, index) => ({
    seq: index + 1,
    payload: JSON.parse(item) as TurnEventPayload,
  }));
}

// ─── In-memory fallback ─────────────────────────────────────────────────────

interface MemoryTurn {
  items: string[];
  expiresAtMs: number;
}

export class InMemoryTurnEventBuffer extends TurnEventBuffer {
  readonly kind = "memory" as const;
  private readonly turns = new Map<string, MemoryTurn>();
  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    super();
    this.now = options.now ?? (() => Date.now());
  }

  async append(turnId: string, payload: TurnEventPayload): Promise<void> {
    const existing = this.live(turnId);
    const turn = existing ?? { items: [], expiresAtMs: 0 };
    turn.items.push(JSON.stringify(payload));
    turn.expiresAtMs = this.now() + TURN_EVENTS_TTL_SECONDS * 1000;
    this.turns.set(turnId, turn);
  }

  async readAll(turnId: string): Promise<StoredTurnEvent[]> {
    const turn = this.live(turnId);
    return turn ? parseStoredEvents(turn.items) : [];
  }

  private live(turnId: string): MemoryTurn | undefined {
    const turn = this.turns.get(turnId);
    if (!turn) return undefined;
    if (turn.expiresAtMs <= this.now()) {
      this.turns.delete(turnId);
      return undefined;
    }
    return turn;
  }
}

// ─── Redis ──────────────────────────────────────────────────────────────────

export class RedisTurnEventBuffer extends TurnEventBuffer {
  readonly kind = "redis" as const;
  private warnedOnRedisError = false;

  constructor(
    private readonly redis: Redis,
    private readonly fallback: TurnEventBuffer = new InMemoryTurnEventBuffer(),
  ) {
    super();
  }

  private degraded(operation: string, error: unknown): void {
    if (!this.warnedOnRedisError) {
      this.warnedOnRedisError = true;
      logger.warn(
        `Assistant turn buffer Redis ${operation} failed — degrading to in-memory buffer (per-instance)`,
        error,
      );
    }
  }

  async append(turnId: string, payload: TurnEventPayload): Promise<void> {
    const key = turnEventsKey(turnId);
    try {
      await this.redis.rpush(key, JSON.stringify(payload));
      await this.redis.expire(key, TURN_EVENTS_TTL_SECONDS);
    } catch (error) {
      this.degraded("append", error);
      await this.fallback.append(turnId, payload);
    }
  }

  async readAll(turnId: string): Promise<StoredTurnEvent[]> {
    try {
      const raw = await this.redis.lrange(turnEventsKey(turnId), 0, -1);
      return parseStoredEvents(raw);
    } catch (error) {
      this.degraded("readAll", error);
      return this.fallback.readAll(turnId);
    }
  }
}

/**
 * Build the turn event buffer: Redis when a raw client exists, else the in-memory buffer (warn once;
 * per-instance limitation, documented).
 */
let warnedNoRedis = false;

export function createTurnEventBuffer(redis: Redis | null): TurnEventBuffer {
  if (redis !== null) {
    return new RedisTurnEventBuffer(redis);
  }
  if (!warnedNoRedis) {
    warnedNoRedis = true;
    logger.warn(
      "Redis unavailable — assistant turn buffer uses the in-memory store (per-instance limitation)",
    );
  }
  return new InMemoryTurnEventBuffer();
}
