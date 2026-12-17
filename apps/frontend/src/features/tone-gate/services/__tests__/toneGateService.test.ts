/**
 * @file services/__tests__/toneGateService.test.ts
 * @description Integration tests for the tone-gate service (Epic 31 Story
 * 31-8; Testing Trophy INTEGRATION tier: service + MSW + real `apiClient`).
 *
 * Covers the status/drills reads, the per-drill attempt POST (multipart body,
 * Idempotency-Key header, retry forwarding the same key), and error mapping
 * including 504 `SPEECH_API_LATENCY_EXCEEDED`, scorer unavailable, auth failure
 * and network errors.
 */
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ERROR_MESSAGES } from "@mandarin/shared-constants";
import type { PitchTake, PitchVerdict } from "shared/components";
import { server } from "src/mocks/server";
import {
  getToneGateDrills,
  getToneGateStatus,
  mapToneGateError,
  submitToneGateAttempt,
} from "../toneGateService";
import type { ToneGateDrill } from "../../types";

const STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";
const DRILLS_URL = "http://localhost:3001/api/v1/tone-gate/drills";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/tone-gate/attempts";

const DRILL: ToneGateDrill = {
  id: "gate-01",
  chinese: "妈麻",
  firstPinyin: "mā",
  secondPinyin: "má",
  firstTone: 1,
  secondTone: 2,
  tonePattern: "1+2",
  audioRef: "audio/tone-gate/gate-01.mp3",
};

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 2, verdict: "pass", label: "má — rising" },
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

describe("getToneGateStatus / getToneGateDrills", () => {
  it("reads the server pass state and the inert drills", async () => {
    server.use(
      http.get(STATUS_URL, () => HttpResponse.json({ passed: true })),
      http.get(DRILLS_URL, () => HttpResponse.json([DRILL])),
    );

    await expect(getToneGateStatus()).resolves.toEqual({ passed: true });
    await expect(getToneGateDrills()).resolves.toEqual([DRILL]);
  });
});

describe("submitToneGateAttempt", () => {
  it("posts the drill, audio, F0 observations and the Idempotency-Key header", async () => {
    let receivedHeader: string | null = null;
    let receivedDrillId: string | null = null;
    let receivedF0: string | null = null;
    let receivedDuration: string | null = null;
    let receivedFileName = "";
    let receivedAudioSize = 0;

    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        receivedHeader = request.headers.get("Idempotency-Key");
        const form = await request.formData();
        receivedDrillId = String(form.get("drillId"));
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

    const result = await submitToneGateAttempt({
      drillId: DRILL.id,
      drillIndex: 0,
      totalDrills: 20,
      take: makeTake("take-abc"),
      idempotencyKey: "take-abc",
    });

    expect(result).toEqual({ status: "in_progress", verdict: VERDICT });
    expect(receivedHeader).toBe("take-abc");
    expect(receivedDrillId).toBe(DRILL.id);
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
      drillId: DRILL.id,
      drillIndex: 0,
      totalDrills: 20,
      take,
      idempotencyKey: take.takeId,
    };
    await submitToneGateAttempt(input);
    await submitToneGateAttempt(input);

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
      submitToneGateAttempt({
        drillId: DRILL.id,
        drillIndex: 0,
        totalDrills: 20,
        take: makeTake(),
        idempotencyKey: "take-1",
      }),
    ).rejects.toMatchObject({ status: 503 });
  });
});

describe("mapToneGateError", () => {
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
      await submitToneGateAttempt({
        drillId: DRILL.id,
        drillIndex: 0,
        totalDrills: 20,
        take: makeTake(),
        idempotencyKey: "take-1",
      });
    } catch (err) {
      caught = err;
    }

    const mapped = mapToneGateError(caught);
    expect(mapped.code).toBe("SPEECH_API_LATENCY_EXCEEDED");
    expect(mapped.message).toBe("Failed to score the take in time");
    expect(ERROR_MESSAGES.SPEECH_API_LATENCY_EXCEEDED).toBeTruthy();
  });

  it("maps a 504 without a server message to the shared latency message", () => {
    const mapped = mapToneGateError({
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
      mapToneGateError({
        message: "Scoring is down",
        status: 503,
        originalError: { response: { status: 503, data: { code: "SCORER_UNAVAILABLE" } } },
      }).code,
    ).toBe("SCORER_UNAVAILABLE");

    const auth = mapToneGateError({
      message: "Unauthorized access",
      status: 401,
      originalError: { response: { status: 401, data: { code: "UNAUTHORIZED" } } },
    });
    expect(auth.code).toBe("SCORER_UNAVAILABLE");
    expect(auth.message).toContain("session expired");

    const network = mapToneGateError({
      message: "Network Error",
      code: "ERR_NETWORK",
      originalError: new Error("Network Error"),
    });
    expect(network.code).toBe("NETWORK");
  });
});
