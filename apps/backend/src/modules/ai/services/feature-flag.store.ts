/**
 * @file apps/backend/src/modules/ai/services/feature-flag.store.ts
 * @description Server-side AI feature-flag store (Epic 34 / Story 34-2).
 *
 *   Resolution order: DB row → 30 s in-memory cache → built-in default.
 *   - A missing row returns the built-in default (the table may start empty).
 *   - An invalid DB value logs + falls back to the default (fail-open).
 *   - A DB failure returns the last cached value when available, else the
 *     default (fail-open with a warning).
 *   - `set` validates the value against the per-key Zod schema before upserting.
 *   No HTTP route mutates flags in v1.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import { AI_FLAG_SCHEMAS, isAIFlagKey } from "../schemas/ai-flag.schemas.js";
import { AI_FLAG_KEYS, type AIFlagKey } from "../types/ai-flags.js";
import { buildAIFlagDefaults } from "./ai-flag-defaults.js";
import type { AIFeatureFlagRepository } from "../repositories/ai-feature-flag.repository.js";

const logger = createLogger("AIFeatureFlagStore");

export const DEFAULT_FLAG_CACHE_TTL_MS = 30_000;

export interface FeatureFlagStoreOptions {
  /** In-memory cache TTL (default 30 s). */
  ttlMs?: number;
  /** Clock (defaults to `Date.now`, overridable with fake timers in tests). */
  now?: () => number;
  /** Defaults builder (defaults to `buildAIFlagDefaults`). */
  defaults?: () => ReturnType<typeof buildAIFlagDefaults>;
}

/** Abstract DI token + contract for the AI flag store. */
export abstract class FeatureFlagStore {
  abstract get<T>(key: AIFlagKey): Promise<T>;
  abstract set(key: AIFlagKey, value: unknown): Promise<void>;
  abstract snapshot(): Promise<Record<AIFlagKey, unknown>>;
}

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

export class DbFeatureFlagStore extends FeatureFlagStore {
  private readonly cache = new Map<AIFlagKey, CacheEntry>();
  private readonly lastKnown = new Map<AIFlagKey, unknown>();
  private readonly ttlMs: number;
  private readonly now: () => number;
  private readonly defaults: () => ReturnType<typeof buildAIFlagDefaults>;

  constructor(
    private readonly repository: AIFeatureFlagRepository,
    options: FeatureFlagStoreOptions = {},
  ) {
    super();
    this.ttlMs = options.ttlMs ?? DEFAULT_FLAG_CACHE_TTL_MS;
    this.now = options.now ?? (() => Date.now());
    this.defaults = options.defaults ?? buildAIFlagDefaults;
  }

  async get<T>(key: AIFlagKey): Promise<T> {
    if (!isAIFlagKey(key)) {
      throw new Error(`Failed to read AI feature flag: unknown key "${String(key)}"`);
    }
    const schema = AI_FLAG_SCHEMAS[key];
    const now = this.now();
    const cached = this.cache.get(key);
    if (cached !== undefined && cached.expiresAt > now) {
      return cached.value as T;
    }

    const fallback = this.defaults()[key];
    try {
      const row = await this.repository.findByKey(key);
      if (!row) {
        this.remember(key, fallback, now);
        return fallback as T;
      }
      const parsed = schema.safeParse(row.value);
      if (!parsed.success) {
        logger.warn(`Invalid AI feature flag value for "${key}" — using built-in default`, {
          issues: parsed.error.issues,
        });
        this.remember(key, fallback, now);
        return fallback as T;
      }
      this.remember(key, parsed.data, now);
      return parsed.data as T;
    } catch (error) {
      logger.warn(`Failed to read AI feature flag "${key}" — using cached/default value`, error);
      const last = this.lastKnown.get(key);
      if (last !== undefined) {
        return last as T;
      }
      return fallback as T;
    }
  }

  async set(key: AIFlagKey, value: unknown): Promise<void> {
    if (!isAIFlagKey(key)) {
      throw new Error(`Failed to set AI feature flag: unknown key "${String(key)}"`);
    }
    const parsed = AI_FLAG_SCHEMAS[key].safeParse(value);
    if (!parsed.success) {
      throw new Error(`Failed to set AI feature flag "${key}": invalid value`);
    }
    await this.repository.upsert(key, parsed.data);
    this.remember(key, parsed.data, this.now());
  }

  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    const defaults = this.defaults();
    const now = this.now();
    const result = {} as Record<AIFlagKey, unknown>;

    let rows: Array<{ key: string; value: unknown }> | null = null;
    try {
      rows = await this.repository.findAll();
    } catch (error) {
      logger.warn("Failed to read AI feature flags snapshot — using cached/default values", error);
    }

    if (rows === null) {
      for (const key of AI_FLAG_KEYS) {
        const last = this.lastKnown.get(key);
        result[key] = last !== undefined ? last : defaults[key];
      }
      return result;
    }

    const byKey = new Map<string, unknown>();
    for (const row of rows) {
      byKey.set(row.key, row.value);
    }

    for (const key of AI_FLAG_KEYS) {
      if (!byKey.has(key)) {
        const value = defaults[key];
        this.remember(key, value, now);
        result[key] = value;
        continue;
      }
      const parsed = AI_FLAG_SCHEMAS[key].safeParse(byKey.get(key));
      if (!parsed.success) {
        logger.warn(`Invalid AI feature flag value for "${key}" — using built-in default`, {
          issues: parsed.error.issues,
        });
        const value = defaults[key];
        this.remember(key, value, now);
        result[key] = value;
        continue;
      }
      this.remember(key, parsed.data, now);
      result[key] = parsed.data;
    }
    return result;
  }

  private remember(key: AIFlagKey, value: unknown, now: number): void {
    this.cache.set(key, { value, expiresAt: now + this.ttlMs });
    this.lastKnown.set(key, value);
  }
}
