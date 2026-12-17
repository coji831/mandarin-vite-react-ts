/**
 * @file services/__tests__/speakingService.test.ts
 * @description Integration tests for the speaking service (Epic 31 Story
 * 31-7; Testing Trophy INTEGRATION tier: service + MSW + real `apiClient`).
 *
 * Covers the prompt mapping from `GET /v1/foundations/data/pinyin-tones`
 * (target contour built from `toneInfo[].contour`, `t = i / (n - 1)`), the
 * attempt POST (multipart body, Idempotency-Key header, retry forwarding the
 * same key), and error mapping including 504 `SPEECH_API_LATENCY_EXCEEDED`,
 * scorer unavailable, auth failure and network errors.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import type { PitchTake, PitchVerdict } from "shared/components";
import type { PinyinTonesPool } from "features/foundations";
import { server } from "src/mocks/server";
import {
  buildTargetContour,
  getSpeakingPrompts,
  mapSpeakingError,
  mapSpeakingPrompts,
  parseTonePattern,
  splitSyllables,
  submitSpeakingAttempt,
} from "../speakingService";

const TONES_URL = "http://localhost:3001/api/v1/foundations/data/pinyin-tones";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/speaking/attempts";

const POOL: PinyinTonesPool = {
  initials: [],
  finals: [],
  combinations: [],
  toneInfo: [
    {
      number: 1,
      name: "First Tone",
      mark: "ˉ",
      pinyinExample: "mā",
      chineseExample: "妈",
      description: "High level",
      contour: [4, 4.5, 5, 5, 5],
      color: "#FF4444",
    },
    {
      number: 2,
      name: "Second",
      mark: "ˊ",
      pinyinExample: "má",
      chineseExample: "麻",
      description: "Rising",
      contour: [3, 3.5, 4, 4.5, 5],
      color: "#ffaa00",
    },
    {
      number: 3,
      name: "Third",
      mark: "ˇ",
      pinyinExample: "mǎ",
      chineseExample: "马",
      description: "Falling-rising",
      contour: [2, 1, 0.5, 1, 4],
      color: "#44aa44",
    },
    {
      number: 4,
      name: "Fourth Tone",
      mark: "ˋ",
      pinyinExample: "mà",
      chineseExample: "骂",
      description: "Falling",
      contour: [5, 4.5, 3, 1, 0],
      color: "#2196F3",
    },
  ],
  tonePairs: [
    {
      id: "pair-1",
      chinese: "你好",
      dictionaryPinyin: "nǐ hǎo",
      spokenPinyin: "ní hǎo",
      rule: "3rd+3rd → 2nd+3rd",
      pattern: "3+3",
    },
    {
      id: "pair-3",
      chinese: "老师",
      dictionaryPinyin: "lǎo shī",
      spokenPinyin: "lǎo shī",
      rule: "3+1",
      pattern: "3+1",
    },
  ],
  toneRules: [],
};

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 3, verdict: "pass", label: "ní" },
    { index: 1, tone: 3, verdict: "pass", label: "hǎo" },
  ],
  summary: "Both syllables matched the target contour.",
};

function makeTake(takeId = "take-1"): PitchTake {
  return {
    takeId,
    audio: new Blob(["audio-bytes"], { type: "audio/webm" }),
    f0: [
      { tMs: 0, hz: 200 },
      { tMs: 400, hz: 240 },
    ],
    durationMs: 900,
  };
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("prompt mapping", () => {
  it("parses tone patterns and splits spoken pinyin into syllable labels", () => {
    expect(parseTonePattern("3+3")).toEqual([3, 3]);
    expect(parseTonePattern("bad+1")).toEqual([1]);
    expect(splitSyllables("ní hǎo")).toEqual(["ní", "hǎo"]);
    expect(splitSyllables("  ")).toEqual([]);
  });

  it("builds the target contour with t = i / (n - 1) and clamps levels to 0–5", () => {
    expect(buildTargetContour([])).toEqual([]);
    expect(buildTargetContour([2, 4, 6])).toEqual([
      { t: 0, level: 2 },
      { t: 0.5, level: 4 },
      { t: 1, level: 5 },
    ]);
    expect(buildTargetContour([3])).toEqual([{ t: 0, level: 3 }]);
  });

  it("maps tonePairs to prompts and concatenates toneInfo contours for the target", () => {
    const prompts = mapSpeakingPrompts(POOL);
    expect(prompts).toHaveLength(2);

    const first = prompts[0];
    expect(first.id).toBe("pair-1");
    expect(first.chinese).toBe("你好");
    expect(first.pattern).toBe("3+3");
    expect(first.syllables).toEqual(["ní", "hǎo"]);
    // Two 3rd-tone 5-point contours → 10 points over [0, 1].
    expect(first.target).toHaveLength(10);
    expect(first.target[0]).toEqual({ t: 0, level: 2 });
    expect(first.target[4]).toEqual({ t: 4 / 9, level: 4 });
    expect(first.target[5]).toEqual({ t: 5 / 9, level: 2 });
    expect(first.target[9]).toEqual({ t: 1, level: 4 });

    const second = prompts[1];
    expect(second.target[0]).toEqual({ t: 0, level: 2 });
    expect(second.target[5]).toEqual({ t: 5 / 9, level: 4 });
    expect(second.target[9]).toEqual({ t: 1, level: 5 });
  });

  it("fetches the pinyin-tones pool through the API client and maps it", async () => {
    let requested = false;
    server.use(
      http.get(TONES_URL, () => {
        requested = true;
        return HttpResponse.json(POOL);
      }),
    );

    const prompts = await getSpeakingPrompts();
    expect(requested).toBe(true);
    expect(prompts.map((prompt) => prompt.id)).toEqual(["pair-1", "pair-3"]);
    expect(prompts[0].target[0]).toEqual({ t: 0, level: 2 });
  });
});

describe("submitSpeakingAttempt", () => {
  it("posts the format, prompt id, audio, F0 observations and the Idempotency-Key header", async () => {
    let receivedHeader: string | null = null;
    let receivedFormat: string | null = null;
    let receivedDrillId: string | null = null;
    let receivedIndex: string | null = null;
    let receivedTotal: string | null = null;
    let receivedF0: string | null = null;
    let receivedDuration: string | null = null;
    let receivedFileName = "";
    let receivedAudioSize = 0;

    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        receivedHeader = request.headers.get("Idempotency-Key");
        const form = await request.formData();
        receivedFormat = String(form.get("format"));
        receivedDrillId = String(form.get("drillId"));
        receivedIndex = String(form.get("drillIndex"));
        receivedTotal = String(form.get("totalDrills"));
        receivedF0 = String(form.get("f0"));
        receivedDuration = String(form.get("durationMs"));
        const audio = form.get("audio");
        receivedFileName =
          audio && typeof audio === "object"
            ? String((audio as { name?: unknown }).name ?? "")
            : "";
        receivedAudioSize = audio && typeof audio === "object" ? (audio as Blob).size : 0;
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );

    const result = await submitSpeakingAttempt({
      format: "shadowing",
      promptId: "pair-1",
      promptIndex: 1,
      totalPrompts: 6,
      take: makeTake("take-abc"),
      idempotencyKey: "take-abc",
    });

    expect(result).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(receivedHeader).toBe("take-abc");
    expect(receivedFormat).toBe("shadowing");
    expect(receivedDrillId).toBe("pair-1");
    expect(receivedIndex).toBe("1");
    expect(receivedTotal).toBe("6");
    expect(receivedF0).toContain("200");
    expect(receivedDuration).toBe("900");
    expect(receivedFileName.length).toBeGreaterThan(0);
    expect(receivedAudioSize).toBeGreaterThan(0);
  });

  it("forwards the same Idempotency-Key when a take is re-submitted on retry", async () => {
    const keys: Array<string | null> = [];
    server.use(
      http.post(ATTEMPTS_URL, ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );

    const take = makeTake("take-retry");
    const input = {
      format: "read-aloud" as const,
      promptId: "pair-1",
      promptIndex: 0,
      totalPrompts: 2,
      take,
      idempotencyKey: take.takeId,
    };
    await submitSpeakingAttempt(input);
    await submitSpeakingAttempt(input);

    expect(keys).toEqual(["take-retry", "take-retry"]);
  });

  it("rejects with the server status on failure (no optimistic verdict)", async () => {
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json(
          { code: "SCORER_UNAVAILABLE", message: "Scoring is down" },
          { status: 503 },
        ),
      ),
    );

    await expect(
      submitSpeakingAttempt({
        format: "shadowing",
        promptId: "pair-1",
        promptIndex: 0,
        totalPrompts: 2,
        take: makeTake(),
        idempotencyKey: "take-1",
      }),
    ).rejects.toMatchObject({ status: 503 });
  });
});

describe("mapSpeakingError", () => {
  it("maps a 504 SPEECH_API_LATENCY_EXCEEDED response to the latency retry code", async () => {
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json(
          { code: "SPEECH_API_LATENCY_EXCEEDED", message: "Failed to score the take in time" },
          { status: 504 },
        ),
      ),
    );

    let caught: unknown;
    try {
      await submitSpeakingAttempt({
        format: "shadowing",
        promptId: "pair-1",
        promptIndex: 0,
        totalPrompts: 2,
        take: makeTake(),
        idempotencyKey: "take-1",
      });
    } catch (err) {
      caught = err;
    }

    const mapped = mapSpeakingError(caught);
    expect(mapped.code).toBe("SPEECH_API_LATENCY_EXCEEDED");
    expect(mapped.message).toBe("Failed to score the take in time");
    expect(ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED).toBeTruthy();
  });

  it("maps a 504 without a server message to the shared latency message", () => {
    const mapped = mapSpeakingError({
      message: "An unexpected error occurred",
      status: 504,
      originalError: { response: { status: 504, data: {} } },
    });
    expect(mapped).toEqual({
      code: "SPEECH_API_LATENCY_EXCEEDED",
      message: ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED,
    });
  });

  it("maps scorer unavailable, auth failure and network failures (never a pass)", () => {
    expect(
      mapSpeakingError({
        message: "Scoring is down",
        status: 503,
        originalError: { response: { status: 503, data: { code: "SCORER_UNAVAILABLE" } } },
      }).code,
    ).toBe("SCORER_UNAVAILABLE");

    const auth = mapSpeakingError({
      message: "Unauthorized access",
      status: 401,
      originalError: { response: { status: 401, data: { code: "UNAUTHORIZED" } } },
    });
    expect(auth.code).toBe("SCORER_UNAVAILABLE");
    expect(auth.message).toContain("session expired");

    const network = mapSpeakingError({
      message: "Network Error",
      code: "ERR_NETWORK",
      originalError: new Error("Network Error"),
    });
    expect(network.code).toBe("NETWORK");
  });
});
