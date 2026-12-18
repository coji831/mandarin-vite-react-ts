/**
 * @file apps/backend/src/modules/audio/services/__tests__/AudioSynthesizer.tts-quota.test.ts
 * @description Unit tests for the TTS generated-audio quota + ledger branch
 *   (Epic 34 / Story 34-7), exercised with the real `QuotaService`, in-memory
 *   counter store and `AICallLogWriter` over fake GCS/TTS/cache/repository
 *   doubles:
 *   - cache hit: no consume, no row, no charge;
 *   - cache miss: `quota.consume({ feature: "tts", ... })` before the vendor
 *     call, one `AICallLog` row per synthesized chunk, guest `guestspend:`
 *     increment, cost from char count × `ai.cost.rates.tts`;
 *   - a multi-sentence passage with one request id charges ONCE and logs one
 *     row per chunk;
 *   - denial throws the 429 `QUOTA_EXHAUSTED` / `AI_CACHE_ONLY` HttpException
 *     BEFORE `tts.synthesizeSpeech` (never a 500 TTS error);
 *   - registered users have no TTS count cap but rows are still logged;
 *   - a provider error after consume keeps the pre-reserved charge and writes
 *     an `ok:false` + `errorCode` row.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { HttpException } from "@nestjs/common";
import type { IAIQuota } from "@mandarin/shared-types";

vi.mock("../../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    cacheHit: vi.fn(),
    cacheMiss: vi.fn(),
  })),
}));

import { AudioPathCache } from "../AudioPathCache.js";
import { AudioSynthesizer } from "../AudioSynthesizer.js";
import type { AIUsageContext } from "../../../ai/index.js";
import { AICallLogWriter, FeatureFlagStore, QuotaService } from "../../../ai/index.js";
import { buildAIFlagDefaults } from "../../../ai/services/ai-flag-defaults.js";
import { InMemoryQuotaCounterStore } from "../../../ai/services/quota-counter.store.js";
import type { AICallLogEntry, AICallLogInsert } from "../../../ai/types/ai-call-log.js";
import type { AIFlagKey } from "../../../ai/types/ai-flags.js";
import type { AICallLogRepository } from "../../../ai/repositories/ai-call-log.repository.js";

const NOW_MS = Date.parse("2026-12-18T10:00:00.000Z");
const NOW_ISO = "2026-12-18T10:00:00.000Z";
const GUEST = "a1b2c3d4e5f60718";
const USER = "user-1";

class FakeFlags extends FeatureFlagStore {
  constructor(private readonly overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
    super();
  }
  async get<T>(key: AIFlagKey): Promise<T> {
    if (key in this.overrides) return this.overrides[key] as T;
    return buildAIFlagDefaults()[key] as T;
  }
  async set(): Promise<void> {
    /* unused */
  }
  async snapshot(): Promise<Record<AIFlagKey, unknown>> {
    return buildAIFlagDefaults();
  }
}

function setup(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
  const rows: AICallLogInsert[] = [];
  const repository = {
    insert: vi.fn(async (entry: AICallLogInsert) => {
      rows.push(entry);
      return { id: `row-${rows.length}`, createdAt: NOW_ISO };
    }),
  } as unknown as AICallLogRepository;
  const flags = new FakeFlags(overrides);
  const counterStore = new InMemoryQuotaCounterStore({ now: () => NOW_MS });
  const quota = new QuotaService({ flags, counterStore, now: () => new Date(NOW_MS) });
  const writer = new AICallLogWriter(repository, counterStore, {
    now: () => new Date(NOW_MS),
    generateId: () => `generated-${rows.length + 1}`,
  });

  const cache = {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const gcs = {
    fileExists: vi.fn().mockResolvedValue(false),
    uploadFile: vi.fn().mockResolvedValue(undefined),
    getSignedUrl: vi.fn(async (path: string) => `https://storage.example.com/${path}`),
  };
  const tts = {
    synthesizeSpeech: vi.fn().mockResolvedValue(new Uint8Array([1, 2, 3])),
    healthCheck: vi.fn(),
  };

  const synthesizer = new AudioSynthesizer(new AudioPathCache(cache), gcs, tts, {
    ai: { quota, writer, flags },
    now: () => new Date(NOW_MS),
  });

  return { synthesizer, quota, counterStore, writer, rows, cache, gcs, tts };
}

describe("AudioSynthesizer TTS quota + ledger (Story 34-7)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("cache hit: no consume, no AICallLog row, no charge", async () => {
    const { synthesizer, quota, rows, gcs, tts, counterStore } = setup();
    gcs.fileExists.mockResolvedValue(true);
    const consumeSpy = vi.spyOn(quota, "consume");

    const result = await synthesizer.synthesizeToPath("你好", "tts/word.mp3", undefined, {
      guestKey: GUEST,
      idempotencyKey: "req-hit",
    });

    expect(result).toEqual({
      audioUrl: "https://storage.example.com/tts/word.mp3",
      cached: true,
    });
    expect(consumeSpy).not.toHaveBeenCalled();
    expect(rows).toHaveLength(0);
    expect(tts.synthesizeSpeech).not.toHaveBeenCalled();
    expect(await counterStore.getString("guestspend:2026-12-18")).toBeNull();
    expect(await counterStore.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({});
  });

  it("cache miss charges the guest meter before synthesis and writes one tts row", async () => {
    const { synthesizer, quota, rows, tts, counterStore } = setup();
    const consumeSpy = vi.spyOn(quota, "consume");

    const result = await synthesizer.synthesizeToPath("你好", "tts/word.mp3", undefined, {
      guestKey: GUEST,
      idempotencyKey: "req-1",
    });

    expect(result.cached).toBe(false);
    expect(consumeSpy).toHaveBeenCalledWith({
      feature: "tts",
      userId: null,
      guestKey: GUEST,
      idempotencyKey: "req-1",
    });
    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      surface: "tts",
      task: "tts",
      userId: null,
      guestKey: GUEST,
      provider: "google_tts",
      promptId: "tts",
      promptVersion: "v1",
      inputTokens: 0,
      outputTokens: 0,
      ok: true,
      schemaValid: true,
      fallback: false,
      errorCode: null,
      costMicros: 32, // 2 chars → round(2 / 1000 × 0.016 × 1e6)
      attempts: 1,
      requestId: "req-1",
    });
    expect(await counterStore.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({
      "tts.calls": "1",
    });
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("32");
  });

  it("a multi-sentence passage with one request id charges once and logs one row per chunk", async () => {
    const { synthesizer, rows, tts, counterStore } = setup();
    const usage: AIUsageContext = { guestKey: GUEST, idempotencyKey: "req-passage" };

    for (let i = 0; i < 6; i += 1) {
      await synthesizer.synthesizeToPath("你好。", `tts/passage/${i}.mp3`, undefined, usage);
    }

    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(6);
    expect(rows).toHaveLength(6);
    expect(rows.every((row) => row.surface === "tts" && row.costMicros === 48)).toBe(true);
    expect(await counterStore.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({
      "tts.calls": "1",
    });
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe(String(48 * 6));
  });

  it("denies the 3rd guest generated call with 429 QUOTA_EXHAUSTED before the vendor call", async () => {
    const { synthesizer, rows, tts } = setup();

    await synthesizer.synthesizeToPath("一", "tts/1.mp3", undefined, { guestKey: GUEST });
    await synthesizer.synthesizeToPath("二", "tts/2.mp3", undefined, { guestKey: GUEST });
    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(2);
    expect(rows).toHaveLength(2);

    const error = await synthesizer
      .synthesizeToPath("三", "tts/3.mp3", undefined, { guestKey: GUEST })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: "QUOTA_EXHAUSTED",
      reason: "tts_quota_exhausted",
    });
    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(2);
    expect(rows).toHaveLength(2);
  });

  it("maps the active guest-spend breaker to 429 AI_CACHE_ONLY before the vendor call", async () => {
    const { synthesizer, rows, tts } = setup({
      "ai.breaker.guestCacheOnlyUntil": "2026-12-18T23:59:59.000Z",
    });

    const error = await synthesizer
      .synthesizeToPath("你好", "tts/word.mp3", undefined, { guestKey: GUEST })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect((error as HttpException).getResponse()).toMatchObject({
      code: "AI_CACHE_ONLY",
      reason: "breaker_cache_only",
    });
    expect(tts.synthesizeSpeech).not.toHaveBeenCalled();
    expect(rows).toHaveLength(0);
  });

  it("registered users have no TTS count cap but each synthesis is still logged", async () => {
    const { synthesizer, rows, tts, counterStore } = setup();

    for (let i = 0; i < 3; i += 1) {
      await synthesizer.synthesizeToPath("你好", `tts/u${i}.mp3`, undefined, {
        userId: USER,
        idempotencyKey: `req-u${i}`,
      });
    }

    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(3);
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.userId === USER && row.guestKey === null)).toBe(true);
    expect(await counterStore.hgetall(`aicall:${USER}:2026-12-18`)).toEqual({
      inputTokens: "0",
      outputTokens: "0",
      calls: "3",
    });
    expect(await counterStore.getString("guestspend:2026-12-18")).toBeNull();
  });

  it("keeps the pre-reserved charge and writes an ok:false row when TTS fails after consume", async () => {
    const { synthesizer, rows, tts, counterStore } = setup();
    tts.synthesizeSpeech.mockRejectedValue(new Error("TTS API down"));

    const error = await synthesizer
      .synthesizeToPath("你好", "tts/word.mp3", undefined, {
        guestKey: GUEST,
        idempotencyKey: "req-fail",
      })
      .catch((err: unknown) => err);

    expect(error).toMatchObject({ code: "TTS_ERROR" });
    expect(rows).toHaveLength(1);
    const row = rows[0] as unknown as AICallLogEntry;
    expect(row).toMatchObject({
      surface: "tts",
      ok: false,
      schemaValid: false,
      errorCode: "provider_error",
      costMicros: 32,
    });
    expect(await counterStore.hgetall(`guestquota:2026-12-18:${GUEST}`)).toEqual({
      "tts.calls": "1",
    });
    expect(await counterStore.getString("guestspend:2026-12-18")).toBe("32");
  });

  it("threads no explicit owner as a guest-less internal call (allowed, no counter write)", async () => {
    const { synthesizer, rows, tts, counterStore } = setup();

    await synthesizer.synthesizeToPath("你好", "tts/internal.mp3");

    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: null, guestKey: null, surface: "tts" });
    expect(await counterStore.getString("guestspend:2026-12-18")).toBeNull();
  });
});
