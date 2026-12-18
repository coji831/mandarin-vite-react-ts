/**
 * @file apps/backend/src/modules/audio/nest/__tests__/tts-route.test.ts
 * @description Hermetic HTTP integration test for `POST /v1/tts` (Epic 34 /
 *   Story 34-7): boots the real `AudioNestController` + `OptionalAuthGuard` +
 *   `AudioService`/`AudioSynthesizer` over fake GCS/TTS clients and the real
 *   `QuotaService` + in-memory counter store + `AICallLogWriter`, proving the
 *   route contract end to end:
 *   - guest cache hit → 200 `{ cached: true }`, no consume, no row, no charge;
 *   - guest cache miss → 200 `{ cached: false }`, row + `guestspend:`; the 3rd
 *     generated call in a day → 429 `QUOTA_EXHAUSTED` before the vendor call;
 *   - active guest-spend breaker → 429 `AI_CACHE_ONLY`;
 *   - registered user (valid bearer) → no TTS count cap, rows still logged.
 *   No DB / Redis / real vendor: the counter store is the in-memory fallback.
 */
import "reflect-metadata";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { Server } from "node:http";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";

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

import { AudioNestController } from "../audio-nest.controller.js";
import { AudioService } from "../../services/AudioService.js";
import { AUDIO_CONFIG_TOKEN } from "../../../../nest/shared/shared.module.js";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { AppExceptionFilter } from "../../../../nest/exception.filter.js";
import { requestIdMiddleware } from "../../../../shared/middleware/errorHandler.js";
import { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { AICallLogWriter, FeatureFlagStore, QuotaService } from "../../../ai/index.js";
import { InMemoryQuotaCounterStore } from "../../../ai/services/quota-counter.store.js";
import { buildAIFlagDefaults } from "../../../ai/services/ai-flag-defaults.js";
import type { AIFlagKey } from "../../../ai/types/ai-flags.js";
import type { AICallLogInsert } from "../../../ai/types/ai-call-log.js";
import type { AICallLogRepository } from "../../../ai/repositories/ai-call-log.repository.js";

const NOW_MS = Date.parse("2026-12-18T10:00:00.000Z");
const NOW_ISO = "2026-12-18T10:00:00.000Z";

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

async function buildApp(overrides: Partial<Record<AIFlagKey, unknown>> = {}) {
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

  const audioService = new AudioService(cache, gcs, tts, { quota, writer, flags });

  const jwtStub = {
    verifyAccessToken: vi.fn(() => ({ userId: "user-1" })),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AudioNestController],
    providers: [
      { provide: AudioService, useValue: audioService },
      { provide: AUDIO_CONFIG_TOKEN, useValue: { voiceDefault: "cmn-CN-Wavenet-B" } },
      { provide: JwtService, useValue: jwtStub },
      OptionalAuthGuard,
    ],
  }).compile();

  const app: INestApplication = moduleRef.createNestApplication();
  app.use(requestIdMiddleware);
  app.useGlobalFilters(new AppExceptionFilter());
  await app.init();

  return {
    app,
    server: app.getHttpServer() as Server,
    rows,
    counterStore,
    gcs,
    tts,
  };
}

const GUEST_HEADERS = {
  "X-Device-Id": "device-1",
  "X-Client-Fingerprint": "fp-1",
};

describe("POST /v1/tts — TTS quota + ledger route contract (Story 34-7)", () => {
  let app: INestApplication | undefined;

  afterEach(async () => {
    if (app) {
      await app.close();
      app = undefined;
    }
  });

  it("guest cache hit: 200 cached true, no consume, no row, no vendor call", async () => {
    const setup = await buildApp();
    app = setup.app;
    setup.gcs.fileExists.mockResolvedValue(true);

    const res = await request(setup.server)
      .post("/v1/tts")
      .set(GUEST_HEADERS)
      .set("X-Request-Id", "req-hit-0001")
      .send({ text: "你好" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ cached: true });
    expect(setup.tts.synthesizeSpeech).not.toHaveBeenCalled();
    expect(setup.rows).toHaveLength(0);
    expect(await setup.counterStore.getString("guestspend:2026-12-18")).toBeNull();
  });

  it("guest cache miss: logs a tts row + guestspend, then the 3rd call is 429 QUOTA_EXHAUSTED before TTS", async () => {
    const setup = await buildApp();
    app = setup.app;

    const first = await request(setup.server)
      .post("/v1/tts")
      .set(GUEST_HEADERS)
      .set("X-Request-Id", "req-0001")
      .send({ text: "你好" });
    const second = await request(setup.server)
      .post("/v1/tts")
      .set(GUEST_HEADERS)
      .set("X-Request-Id", "req-0002")
      .send({ text: "世界" });
    const third = await request(setup.server)
      .post("/v1/tts")
      .set(GUEST_HEADERS)
      .set("X-Request-Id", "req-0003")
      .send({ text: "再见" });

    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ cached: false });
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(third.body).toMatchObject({ code: "QUOTA_EXHAUSTED", reason: "tts_quota_exhausted" });
    expect(setup.tts.synthesizeSpeech).toHaveBeenCalledTimes(2);
    expect(setup.rows).toHaveLength(2);
    expect(setup.rows[0]).toMatchObject({
      surface: "tts",
      task: "tts",
      provider: "google_tts",
      requestId: "req-0001",
    });
    expect(await setup.counterStore.getString("guestspend:2026-12-18")).toBe(String(32 * 2));
  });

  it("active guest-spend breaker: 429 AI_CACHE_ONLY before any vendor call", async () => {
    const setup = await buildApp({
      "ai.breaker.guestCacheOnlyUntil": "2026-12-18T23:59:59.000Z",
    });
    app = setup.app;

    const res = await request(setup.server)
      .post("/v1/tts")
      .set(GUEST_HEADERS)
      .set("X-Request-Id", "req-breaker-1")
      .send({ text: "你好" });

    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({ code: "AI_CACHE_ONLY", reason: "breaker_cache_only" });
    expect(setup.tts.synthesizeSpeech).not.toHaveBeenCalled();
    expect(setup.rows).toHaveLength(0);
  });

  it("registered user: no TTS count cap (3 calls succeed) and every row is logged under the userId", async () => {
    const setup = await buildApp();
    app = setup.app;

    for (let i = 0; i < 3; i += 1) {
      const res = await request(setup.server)
        .post("/v1/tts")
        .set("Authorization", "Bearer valid-token")
        .set("X-Request-Id", `req-user-000${i}`)
        .send({ text: `你好${i === 0 ? "" : "。"}` });
      expect(res.status).toBe(200);
    }

    expect(setup.tts.synthesizeSpeech).toHaveBeenCalledTimes(3);
    expect(setup.rows).toHaveLength(3);
    expect(setup.rows.every((row) => row.userId === "user-1" && row.guestKey === null)).toBe(true);
    expect(await setup.counterStore.hgetall("aicall:user-1:2026-12-18")).toEqual({
      inputTokens: "0",
      outputTokens: "0",
      calls: "3",
    });
    expect(await setup.counterStore.getString("guestspend:2026-12-18")).toBeNull();
  });
});
