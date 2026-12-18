/**
 * @file apps/backend/src/modules/ai/services/quota-counter.store.ts
 * @description Module-local quota counter store (Epic 34 / Stories 34-3, 34-5).
 *
 *   A thin atomic-counter surface on the raw ioredis client (Lua
 *   check-and-increment for guest quotas) with an in-memory fallback when
 *   Redis is absent (or errors at call time; per-instance, documented
 *   limitation). `CacheService` / `RedisLockManager` are not modified.
 *
 *   Key formats (all roll at UTC midnight; `EXPIREAT` = next UTC midnight + 1 h):
 *     guestquota:<YYYY-MM-DD>:<guestKey>   hash (ai.total, ai.<feature>,
 *                                          conv.sessions, conv.turns,
 *                                          conv.sessionId, tts.calls)
 *     aicall:<userId>:<YYYY-MM-DD>         hash (inputTokens, outputTokens, calls)
 *     guestspend:<YYYY-MM-DD>              string integer micro-USD
 *     quota:charge:<owner>:<key>           string JSON decision, TTL 24 h
 *     guestbreaker:<YYYY-MM-DD>            mirror of the breaker flag
 */

import type { Redis } from "ioredis";
import { createLogger } from "../../../shared/utils/logger.js";

const logger = createLogger("QuotaCounterStore");

export type QuotaCounterStoreKind = "redis" | "memory";

export interface GuestMeter {
  field: string;
  cap: number;
  amount?: number;
}

export interface GuestConsumeResult {
  allowed: boolean;
  /** First meter that denied the check (null when allowed). */
  exceededField: string | null;
  /** Post-increment values (unchanged on denial) per meter field. */
  values: Record<string, number>;
  /** Remaining headroom per meter field after an allowed consume (or current on denial). */
  remaining: Record<string, number>;
}

/** Abstract DI token + contract for the quota counter store. */
export abstract class QuotaCounterStore {
  abstract readonly kind: QuotaCounterStoreKind;
  abstract guestConsume(
    hashKey: string,
    meters: GuestMeter[],
    resetAtEpoch: number,
  ): Promise<GuestConsumeResult>;
  abstract hgetall(hashKey: string): Promise<Record<string, string>>;
  abstract incrementHash(
    hashKey: string,
    field: string,
    amount: number,
    resetAtEpoch: number,
  ): Promise<number>;
  abstract setHashField(
    hashKey: string,
    field: string,
    value: string,
    resetAtEpoch: number,
  ): Promise<void>;
  abstract incrementString(key: string, amount: number, resetAtEpoch: number): Promise<number>;
  abstract getString(key: string): Promise<string | null>;
  abstract setNxEx(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  abstract setEx(key: string, value: string, ttlSeconds: number): Promise<void>;
  abstract get(key: string): Promise<string | null>;
}

// ─── In-memory fallback ─────────────────────────────────────────────────────

interface MemoryHash {
  values: Map<string, string>;
  expiresAtMs: number | null;
}

interface MemoryString {
  value: string;
  expiresAtMs: number | null;
}

export class InMemoryQuotaCounterStore extends QuotaCounterStore {
  readonly kind = "memory" as const;
  private readonly hashes = new Map<string, MemoryHash>();
  private readonly strings = new Map<string, MemoryString>();
  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    super();
    this.now = options.now ?? (() => Date.now());
  }

  private liveHash(key: string): MemoryHash {
    const existing = this.hashes.get(key);
    if (!existing) return { values: new Map(), expiresAtMs: null };
    if (existing.expiresAtMs !== null && existing.expiresAtMs <= this.now()) {
      this.hashes.delete(key);
      return { values: new Map(), expiresAtMs: null };
    }
    return existing;
  }

  private liveString(key: string): MemoryString | null {
    const existing = this.strings.get(key);
    if (!existing) return null;
    if (existing.expiresAtMs !== null && existing.expiresAtMs <= this.now()) {
      this.strings.delete(key);
      return null;
    }
    return existing;
  }

  async guestConsume(
    hashKey: string,
    meters: GuestMeter[],
    resetAtEpoch: number,
  ): Promise<GuestConsumeResult> {
    const hash = this.liveHash(hashKey);
    const expiresAtMs = resetAtEpoch * 1000;
    const values: Record<string, number> = {};
    const remaining: Record<string, number> = {};
    const planned: Array<{ field: string; next: number; cap: number }> = [];
    let exceededField: string | null = null;

    for (const meter of meters) {
      const amount = meter.amount ?? 1;
      const current = Number(hash.values.get(meter.field) ?? "0") || 0;
      values[meter.field] = current;
      remaining[meter.field] = Math.max(0, meter.cap - current);
      if (exceededField === null && current + amount > meter.cap) {
        exceededField = meter.field;
      }
      planned.push({ field: meter.field, next: current + amount, cap: meter.cap });
    }

    if (exceededField !== null) {
      return { allowed: false, exceededField, values, remaining };
    }

    for (const item of planned) {
      hash.values.set(item.field, String(item.next));
      values[item.field] = item.next;
      remaining[item.field] = Math.max(0, item.cap - item.next);
    }
    hash.expiresAtMs = Math.max(hash.expiresAtMs ?? 0, expiresAtMs);
    this.hashes.set(hashKey, hash);
    return { allowed: true, exceededField: null, values, remaining };
  }

  async hgetall(hashKey: string): Promise<Record<string, string>> {
    const hash = this.liveHash(hashKey);
    return Object.fromEntries(hash.values.entries());
  }

  async incrementHash(
    hashKey: string,
    field: string,
    amount: number,
    resetAtEpoch: number,
  ): Promise<number> {
    const hash = this.liveHash(hashKey);
    const current = Number(hash.values.get(field) ?? "0") || 0;
    const next = current + amount;
    hash.values.set(field, String(next));
    hash.expiresAtMs = Math.max(hash.expiresAtMs ?? 0, resetAtEpoch * 1000);
    this.hashes.set(hashKey, hash);
    return next;
  }

  async setHashField(
    hashKey: string,
    field: string,
    value: string,
    resetAtEpoch: number,
  ): Promise<void> {
    const hash = this.liveHash(hashKey);
    hash.values.set(field, value);
    hash.expiresAtMs = Math.max(hash.expiresAtMs ?? 0, resetAtEpoch * 1000);
    this.hashes.set(hashKey, hash);
  }

  async incrementString(key: string, amount: number, resetAtEpoch: number): Promise<number> {
    const existing = this.liveString(key);
    const current = existing ? Number(existing.value) || 0 : 0;
    const next = current + amount;
    this.strings.set(key, { value: String(next), expiresAtMs: resetAtEpoch * 1000 });
    return next;
  }

  async getString(key: string): Promise<string | null> {
    return this.liveString(key)?.value ?? null;
  }

  async setNxEx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (this.liveString(key) !== null) return false;
    this.strings.set(key, { value, expiresAtMs: this.now() + ttlSeconds * 1000 });
    return true;
  }

  async setEx(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.strings.set(key, { value, expiresAtMs: this.now() + ttlSeconds * 1000 });
  }

  async get(key: string): Promise<string | null> {
    return this.liveString(key)?.value ?? null;
  }
}

// ─── Redis (raw ioredis + Lua) ──────────────────────────────────────────────

/**
 * Atomic guest check-and-increment. ARGV: resetAtEpoch, meterCount, then
 * (field, cap, amount) triples. Returns `{ allowedFlag, exceededField,
 * [[field, value, remaining], ...] }`. Denied → no field is incremented.
 */
export const GUEST_CONSUME_LUA = `
local key = KEYS[1]
local resetAt = tonumber(ARGV[1])
local count = tonumber(ARGV[2])
local entries = {}
for i = 1, count do
  local base = 3 + (i - 1) * 3
  local field = ARGV[base]
  local cap = tonumber(ARGV[base + 1])
  local amount = tonumber(ARGV[base + 2])
  local current = tonumber(redis.call("HGET", key, field)) or 0
  entries[i] = { field, current, cap, amount }
end
local deniedField = ""
for i = 1, count do
  local e = entries[i]
  if (e[2] + e[4]) > e[3] then
    deniedField = e[1]
    break
  end
end
local result = {}
if deniedField == "" then
  for i = 1, count do
    local e = entries[i]
    local nextValue = redis.call("HINCRBY", key, e[1], e[4])
    local remaining = e[3] - nextValue
    if remaining < 0 then remaining = 0 end
    result[#result + 1] = { e[1], nextValue, remaining }
  end
  redis.call("EXPIREAT", key, resetAt)
  return { 1, "", result }
else
  for i = 1, count do
    local e = entries[i]
    local remaining = e[3] - e[2]
    if remaining < 0 then remaining = 0 end
    result[#result + 1] = { e[1], e[2], remaining }
  end
  return { 0, deniedField, result }
end
`;

function toNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseGuestConsumeReply(reply: unknown): GuestConsumeResult {
  if (!Array.isArray(reply) || reply.length < 3) {
    return { allowed: false, exceededField: "__invalid_reply__", values: {}, remaining: {} };
  }
  const allowed = toNumber(reply[0]) === 1;
  const exceededField = String(reply[1] ?? "") || null;
  const entries = Array.isArray(reply[2]) ? (reply[2] as unknown[]) : [];
  const values: Record<string, number> = {};
  const remaining: Record<string, number> = {};
  for (const entry of entries) {
    if (!Array.isArray(entry) || entry.length < 3) continue;
    const field = String(entry[0]);
    values[field] = toNumber(entry[1]);
    remaining[field] = toNumber(entry[2]);
  }
  return { allowed, exceededField, values, remaining };
}

export class RedisQuotaCounterStore extends QuotaCounterStore {
  readonly kind = "redis" as const;
  private warnedOnRedisError = false;

  constructor(
    private readonly redis: Redis,
    private readonly fallback: QuotaCounterStore = new InMemoryQuotaCounterStore(),
  ) {
    super();
  }

  private degraded(operation: string, error: unknown): void {
    if (!this.warnedOnRedisError) {
      this.warnedOnRedisError = true;
      logger.warn(
        `AI quota counter Redis ${operation} failed — degrading to in-memory counter (per-instance)`,
        error,
      );
    }
  }

  async guestConsume(
    hashKey: string,
    meters: GuestMeter[],
    resetAtEpoch: number,
  ): Promise<GuestConsumeResult> {
    const args: string[] = [String(resetAtEpoch), String(meters.length)];
    for (const meter of meters) {
      args.push(meter.field, String(meter.cap), String(meter.amount ?? 1));
    }
    try {
      const reply = await this.redis.eval(GUEST_CONSUME_LUA, 1, hashKey, ...args);
      return parseGuestConsumeReply(reply);
    } catch (error) {
      this.degraded("guestConsume", error);
      return this.fallback.guestConsume(hashKey, meters, resetAtEpoch);
    }
  }

  async hgetall(hashKey: string): Promise<Record<string, string>> {
    try {
      const raw = await this.redis.hgetall(hashKey);
      return raw ?? {};
    } catch (error) {
      this.degraded("hgetall", error);
      return this.fallback.hgetall(hashKey);
    }
  }

  async incrementHash(
    hashKey: string,
    field: string,
    amount: number,
    resetAtEpoch: number,
  ): Promise<number> {
    try {
      const next = await this.redis.hincrby(hashKey, field, amount);
      await this.redis.expireat(hashKey, resetAtEpoch);
      return toNumber(next);
    } catch (error) {
      this.degraded("incrementHash", error);
      return this.fallback.incrementHash(hashKey, field, amount, resetAtEpoch);
    }
  }

  async setHashField(
    hashKey: string,
    field: string,
    value: string,
    resetAtEpoch: number,
  ): Promise<void> {
    try {
      await this.redis.hset(hashKey, field, value);
      await this.redis.expireat(hashKey, resetAtEpoch);
    } catch (error) {
      this.degraded("setHashField", error);
      await this.fallback.setHashField(hashKey, field, value, resetAtEpoch);
    }
  }

  async incrementString(key: string, amount: number, resetAtEpoch: number): Promise<number> {
    try {
      const next = await this.redis.incrby(key, amount);
      await this.redis.expireat(key, resetAtEpoch);
      return toNumber(next);
    } catch (error) {
      this.degraded("incrementString", error);
      return this.fallback.incrementString(key, amount, resetAtEpoch);
    }
  }

  async getString(key: string): Promise<string | null> {
    try {
      return await this.redis.get(key);
    } catch (error) {
      this.degraded("getString", error);
      return this.fallback.getString(key);
    }
  }

  async setNxEx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    try {
      const result = await this.redis.set(key, value, "EX", ttlSeconds, "NX");
      return result === "OK";
    } catch (error) {
      this.degraded("setNxEx", error);
      return this.fallback.setNxEx(key, value, ttlSeconds);
    }
  }

  async setEx(key: string, value: string, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(key, value, "EX", ttlSeconds);
    } catch (error) {
      this.degraded("setEx", error);
      await this.fallback.setEx(key, value, ttlSeconds);
    }
  }

  async get(key: string): Promise<string | null> {
    try {
      return await this.redis.get(key);
    } catch (error) {
      this.degraded("get", error);
      return this.fallback.get(key);
    }
  }
}

let warnedNoRedis = false;

/**
 * Build the module-local counter store: Redis when a raw client exists, else
 * the in-memory fallback (warn once; per-instance limitation, documented).
 */
export function createQuotaCounterStore(redis: Redis | null): QuotaCounterStore {
  if (redis !== null) {
    return new RedisQuotaCounterStore(redis);
  }
  if (!warnedNoRedis) {
    warnedNoRedis = true;
    logger.warn(
      "Redis unavailable — AI quota counters use the in-memory store (per-instance limitation)",
    );
  }
  return new InMemoryQuotaCounterStore();
}
