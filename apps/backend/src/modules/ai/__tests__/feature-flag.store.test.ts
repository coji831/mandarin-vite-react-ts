/**
 * @file apps/backend/src/modules/ai/__tests__/feature-flag.store.test.ts
 * @description Unit tests for `DbFeatureFlagStore` (Epic 34 / Story 34-2):
 * defaults on a missing row, 30 s cache TTL (fake timers), invalid-value
 * fallback, DB-error fail-open, per-key schema rejections on `set`, and
 * `snapshot()` (all defaults on empty; overrides; invalid → default).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn,
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { DbFeatureFlagStore } from "../services/feature-flag.store.js";
import { buildAIFlagDefaults } from "../services/ai-flag-defaults.js";
import { AI_FLAG_KEYS, type AIFlagKey } from "../types/ai-flags.js";
import type { AIFeatureFlagRepository } from "../repositories/ai-feature-flag.repository.js";

function makeRepo() {
  return {
    findByKey: vi.fn(),
    findAll: vi.fn(),
    upsert: vi.fn(),
  };
}

type FakeRepo = ReturnType<typeof makeRepo>;

function makeStore(repo: FakeRepo): DbFeatureFlagStore {
  return new DbFeatureFlagStore(repo as unknown as AIFeatureFlagRepository);
}

describe("DbFeatureFlagStore (Story 34-2)", () => {
  let repo: FakeRepo;

  beforeEach(() => {
    repo = makeRepo();
    warn.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the built-in default when the flag row is missing", async () => {
    repo.findByKey.mockResolvedValue(null);
    const store = makeStore(repo);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(5);
    expect(repo.findByKey).toHaveBeenCalledWith("ai.quota.guestAiBucketPerDay");
  });

  it("returns a validated DB row value when present", async () => {
    repo.findByKey.mockResolvedValue({ key: "ai.quota.guestAiBucketPerDay", value: 7 });
    const store = makeStore(repo);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(7);
  });

  it("caches the value for 30 s (fake timers) then re-reads the DB", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T00:00:00.000Z"));
    repo.findByKey.mockResolvedValue({ key: "ai.quota.guestAiBucketPerDay", value: 7 });
    const store = makeStore(repo);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(7);
    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(7);
    expect(repo.findByKey).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(29_999);
    await store.get<number>("ai.quota.guestAiBucketPerDay");
    expect(repo.findByKey).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2);
    repo.findByKey.mockResolvedValue({ key: "ai.quota.guestAiBucketPerDay", value: 8 });
    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(8);
    expect(repo.findByKey).toHaveBeenCalledTimes(2);
  });

  it("falls back to the default and warns on an invalid DB value", async () => {
    repo.findByKey.mockResolvedValue({ key: "ai.quota.guestAiBucketPerDay", value: -1 });
    const store = makeStore(repo);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(5);
    expect(warn).toHaveBeenCalled();
  });

  it("falls back to the default for a structurally invalid nested value", async () => {
    repo.findByKey.mockResolvedValue({
      key: "ai.quota.guestFeaturePerDay",
      value: { mnemonics: 5, quiz_feedback: 3, passage: 1, made_for_you: 1 },
    });
    const store = makeStore(repo);

    const caps = await store.get<Record<string, number>>("ai.quota.guestFeaturePerDay");
    expect(caps).toEqual(buildAIFlagDefaults()["ai.quota.guestFeaturePerDay"]);
  });

  it("returns the cached value when the DB fails after a successful read, else the default", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T00:00:00.000Z"));
    repo.findByKey.mockResolvedValueOnce({ key: "ai.quota.guestAiBucketPerDay", value: 9 });
    const store = makeStore(repo);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(9);

    vi.advanceTimersByTime(31_000);
    repo.findByKey.mockRejectedValue(new Error("db down"));
    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(9);

    await expect(store.get<number>("ai.quota.guestTtsPerDay")).resolves.toBe(2);
    expect(warn).toHaveBeenCalled();
  });

  it("set validates against the per-key schema and updates the cache", async () => {
    repo.upsert.mockResolvedValue(undefined);
    const store = makeStore(repo);

    await store.set("ai.quota.guestAiBucketPerDay", 3);
    expect(repo.upsert).toHaveBeenCalledWith("ai.quota.guestAiBucketPerDay", 3);

    await expect(store.get<number>("ai.quota.guestAiBucketPerDay")).resolves.toBe(3);
    expect(repo.findByKey).not.toHaveBeenCalled();
  });

  it.each([
    ["ai.quota.guestAiBucketPerDay", -1],
    ["ai.quota.guestTtsPerDay", 1.5],
    ["ai.alerts.guestSpendAlertPct", 101],
    ["ai.retention.fullPayloadMonths", 0],
    ["ai.retention.enabled", "yes"],
    ["ai.routing.providers", { "gemini-3.1-pro": { kind: "openai", model: "x" } }],
    ["ai.routing.taskProviders", { not_a_task: ["gemini-3.1-pro"] }],
    ["ai.quota.userDailyTokens", { input: 1 }],
  ] as Array<[AIFlagKey, unknown]>)("set rejects an invalid value for %s", async (key, value) => {
    const store = makeStore(repo);

    await expect(store.set(key, value)).rejects.toThrow(/Failed to set AI feature flag/);
    expect(repo.upsert).not.toHaveBeenCalled();
  });

  it("rejects an unknown key on get and set", async () => {
    const store = makeStore(repo);

    await expect(store.get("ai.unknown" as AIFlagKey)).rejects.toThrow(
      /Failed to read AI feature flag/,
    );
    await expect(store.set("ai.unknown" as AIFlagKey, 1)).rejects.toThrow(
      /Failed to set AI feature flag/,
    );
  });

  it("snapshot returns all defaults when the table is empty", async () => {
    repo.findAll.mockResolvedValue([]);
    const store = makeStore(repo);

    const snapshot = await store.snapshot();

    expect(Object.keys(snapshot).sort()).toEqual([...AI_FLAG_KEYS].sort());
    expect(snapshot).toEqual(buildAIFlagDefaults());
  });

  it("snapshot applies valid rows and falls back to defaults for invalid ones", async () => {
    repo.findAll.mockResolvedValue([
      { key: "ai.quota.guestAiBucketPerDay", value: 2 },
      { key: "ai.quota.guestTtsPerDay", value: "not-a-number" },
    ]);
    const store = makeStore(repo);

    const snapshot = await store.snapshot();

    expect(snapshot["ai.quota.guestAiBucketPerDay"]).toBe(2);
    expect(snapshot["ai.quota.guestTtsPerDay"]).toBe(2);
    expect(warn).toHaveBeenCalled();
  });

  it("snapshot falls back to cached/default values when the DB fails", async () => {
    repo.findAll.mockRejectedValue(new Error("db down"));
    const store = makeStore(repo);

    const snapshot = await store.snapshot();
    expect(snapshot).toEqual(buildAIFlagDefaults());
  });
});
