/**
 * @file apps/backend/src/modules/audio/services/__tests__/top200-audio-check.test.ts
 * @description Epic 38 / Story 38-6 — the Top-200 audio check, promoted from the
 * report-only verdict of Story 28-6 AC4 to an assertion.
 *
 * Every `casualSpokenRank` word must resolve through `POST /v1/tts`
 * (`AudioService.getTtsUrl`, runtime synthesis, default voice) to a reference
 * `tts/{hash}.mp3`. GCS, the TTS client and Redis are in-memory stubs: this test
 * never calls the real provider. The live-synthesis probe is the owner-run,
 * opt-in `scripts/verify/probe-top200-tts.ts`.
 */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";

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

import { AudioService } from "../AudioService.js";
import { audioConfig } from "../../config.js";
import { computeTTSHash, defaultWordPath } from "../paths.js";

const CONTENT = path.resolve(process.cwd(), "../../content/seed/phase2");

interface WordRow {
  id: string;
  simplified: string;
}

const words: WordRow[] = JSON.parse(fs.readFileSync(path.join(CONTENT, "words.json"), "utf-8"));
const wordTags: { casualSpokenRank: Array<{ wordId: string; rank: number }> } = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "word-tags.json"), "utf-8"),
);

function top200(): Array<{ wordId: string; rank: number; text: string }> {
  const textById = new Map(words.map((row) => [row.id, row.simplified]));
  return wordTags.casualSpokenRank.map(({ wordId, rank }) => ({
    wordId,
    rank,
    text: textById.get(wordId) ?? "",
  }));
}

function makeService() {
  const uploaded = new Set<string>();
  const gcs = {
    fileExists: vi.fn(async (p: string) => uploaded.has(p)),
    uploadFile: vi.fn(async (p: string) => {
      uploaded.add(p);
    }),
    getSignedUrl: vi.fn(async (p: string) => `https://signed.test/${p}`),
  };
  const tts = {
    synthesizeSpeech: vi.fn(async () => new Uint8Array([1, 2, 3])),
    healthCheck: vi.fn(async () => true),
  };
  const cache = {
    get: vi.fn(async () => null),
    set: vi.fn(async () => undefined),
    delete: vi.fn(async () => undefined),
  };
  return { service: new AudioService(cache, gcs, tts), gcs, tts };
}

describe("Top-200 audio check (28-6 AC4 promoted)", () => {
  it("covers exactly 200 ranked words, each with Hanzi text", () => {
    const rows = top200();
    expect(rows).toHaveLength(200);
    expect(rows.filter((row) => row.text === "")).toEqual([]);
  });

  it("targets the runtime synthesis route", () => {
    expect(ROUTE_PATTERNS.ttsAudio).toBe("/v1/tts");
  });

  it("resolves every Top-200 word to a tts/{hash}.mp3 reference with zero failures", async () => {
    const { service, tts } = makeService();
    const unresolved: string[] = [];
    const paths = new Map<string, string>();

    for (const row of top200()) {
      try {
        const result = await service.getTtsUrl(row.text, audioConfig.voiceDefault);
        const expectedPath = defaultWordPath(computeTTSHash(row.text, audioConfig.voiceDefault));
        expect(result.audioUrl).toContain(expectedPath);
        paths.set(row.wordId, expectedPath);
      } catch {
        unresolved.push(row.text);
      }
    }

    expect(unresolved).toEqual([]);
    expect(paths.size).toBe(200);
    // Runtime synthesis only: the stubbed provider is the sole synthesis path.
    expect(tts.synthesizeSpeech.mock.calls.length).toBeLessThanOrEqual(200);
  });

  it("fails the check for a word the input gate rejects", async () => {
    const { service } = makeService();
    await expect(service.getTtsUrl("ba1", audioConfig.voiceDefault)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});
