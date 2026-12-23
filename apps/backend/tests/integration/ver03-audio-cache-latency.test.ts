/**
 * @file apps/backend/tests/integration/ver03-audio-cache-latency.test.ts
 * @description Epic 48 / Story 48-10 (VER-03): the audio cache latency check on the existing signed-URL
 *   and cache path, in process. `AudioService.getTtsUrl` runs the real exists-or-synthesize primitive
 *   (`AudioSynthesizer`), the real path cache (`AudioPathCache`) and the real URL signer call. Only the
 *   three external ports are stubbed: the GCS object store, the Google TTS client and the Redis cache.
 *
 *   Asserted:
 *   - the first call on a text is a miss (`cached: false`): one synthesis and one upload;
 *   - the second call is a cache hit (`cached: true`) with a signed URL, and triggers no synthesis;
 *   - a fixed run of cache-hit calls (CALLS, stated below) all return `cached: true`, and the TTS stub
 *     is still called exactly once for the whole run.
 *
 *   Measured and recorded, not gated: the p50 and p95 of the signed-URL path, in milliseconds. The
 *   story sets no latency ceiling, so the figures are recorded verbatim in the story record.
 *
 *   Not claimed (recorded as narrowings in the story): GCS network latency, the CDN (none exists in the
 *   tree; out of v1), and any load profile. The stubbed signer does not sign; the timing covers the
 *   service path only, not the cryptographic cost of a real GCS signature.
 *
 *   No database, no network. Run: cd apps/backend && npm run test:integration
 */
import { performance } from "node:perf_hooks";
import { describe, it, expect, vi } from "vitest";
import { AudioService } from "../../src/modules/audio/services/AudioService.js";
import { audioConfig } from "../../src/modules/audio/config.js";
import type {
  CacheServiceLike,
  GcsClientLike,
  TtsClientLike,
} from "../../src/modules/audio/types/audio.js";

/** Cache-hit calls timed after one warm-up miss. Stated in the story record. */
const CALLS = 1000;
/** Hanzi text with one token, so it passes the word-count and Hanzi checks in `AudioService`. */
const TEXT = "你好世界";

/** Nearest-rank percentile over a sorted copy of the samples. */
function percentile(samples: readonly number[], fraction: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  const rank = Math.ceil(fraction * sorted.length);
  return sorted[Math.max(0, rank - 1)];
}

function stubCache(): CacheServiceLike {
  const store = new Map<string, string>();
  return {
    get: async (key) => store.get(key) ?? null,
    set: async (key, value) => {
      store.set(key, value);
    },
    delete: async (key) => {
      store.delete(key);
    },
  };
}

function stubGcs(): { gcs: GcsClientLike; objects: Set<string>; uploads: { count: number } } {
  const objects = new Set<string>();
  const uploads = { count: 0 };
  const gcs: GcsClientLike = {
    fileExists: async (path) => objects.has(path),
    uploadFile: async (path) => {
      uploads.count += 1;
      objects.add(path);
    },
    getSignedUrl: async (path, expirySeconds = audioConfig.signedUrlTtlSeconds) =>
      `https://storage.googleapis.com/stub-bucket/${path}?X-Goog-Expires=${expirySeconds}&X-Goog-Signature=stub`,
    getPublicUrl: (path) => `https://storage.googleapis.com/stub-bucket/${path}`,
  };
  return { gcs, objects, uploads };
}

function stubTts(): TtsClientLike & { synthesizeSpeech: ReturnType<typeof vi.fn> } {
  return {
    synthesizeSpeech: vi.fn(async () => Buffer.from("stub-mp3")),
    healthCheck: async () => true,
  };
}

describe("VER-03 audio cache latency, signed-URL and cache path (in process)", () => {
  it("returns a miss on the first call and a cache hit with a signed URL on the second", async () => {
    const tts = stubTts();
    const { gcs, uploads } = stubGcs();
    const service = new AudioService(stubCache(), gcs, tts);

    const first = await service.getTtsUrl(TEXT);
    const second = await service.getTtsUrl(TEXT);

    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(second.audioUrl).toContain("X-Goog-Signature=stub");
    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(1);
    expect(uploads.count).toBe(1);
  });

  it(`times ${CALLS} cache-hit calls, all cached, with exactly one synthesis for the run`, async () => {
    const tts = stubTts();
    const { gcs, uploads } = stubGcs();
    const service = new AudioService(stubCache(), gcs, tts);
    await service.getTtsUrl(TEXT); // warm-up miss: the one synthesis of the run

    const samples: number[] = [];
    let hits = 0;
    for (let call = 0; call < CALLS; call += 1) {
      const started = performance.now();
      const result = await service.getTtsUrl(TEXT);
      samples.push(performance.now() - started);
      if (result.cached) hits += 1;
    }

    const p50 = percentile(samples, 0.5);
    const p95 = percentile(samples, 0.95);
    const max = Math.max(...samples);
    console.log(
      `VER-03 audio signed-URL path (in process, stubbed GCS, TTS and cache): cache-hit calls ${CALLS}, cached ${hits}, synthesis calls ${tts.synthesizeSpeech.mock.calls.length}, uploads ${uploads.count}, p50 ${p50.toFixed(4)} ms, p95 ${p95.toFixed(4)} ms, max ${max.toFixed(4)} ms`,
    );

    expect(hits).toBe(CALLS);
    expect(tts.synthesizeSpeech).toHaveBeenCalledTimes(1);
    expect(uploads.count).toBe(1);
    expect(Number.isFinite(p95)).toBe(true);
    expect(p95).toBeGreaterThanOrEqual(0);
  });
});
