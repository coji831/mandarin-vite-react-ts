/**
 * @file hooks/__tests__/useSpeakingSession.test.tsx
 * @description Hook tests for `useSpeakingSession` (Epic 31 Story 31-7):
 * format from the URL (`shadowing` default, `read-aloud`), prompt loading and
 * error + reload, take → Score → server verdict, double-submit guard,
 * UI-FIX-07 same-take/same-key retry on 504, guest quota exhaust, prompt
 * advance and exit navigation.
 */
import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PitchTake, PitchVerdict } from "shared/components";
import type { PinyinTonesPool } from "features/foundations";
import { server } from "src/mocks/server";
import { useSpeakingSession } from "../useSpeakingSession";
import type { SpeakingAttemptResponse } from "../../types";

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
      number: 3,
      name: "Third",
      mark: "ˇ",
      pinyinExample: "mǎ",
      chineseExample: "马",
      description: "Falling-rising",
      contour: [2, 1, 0.5, 1, 4],
      color: "#44aa44",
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
    f0: [{ tMs: 0, hz: 200 }],
    durationMs: 800,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let route = "/speak";
let lastLocation = "";

function LocationProbe() {
  const location = useLocation();
  lastLocation = `${location.pathname}${location.search}`;
  return null;
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe />
      {children}
    </MemoryRouter>
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  route = "/speak";
  lastLocation = "";
  server.use(
    http.get(TONES_URL, () => HttpResponse.json(POOL)),
    http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "in_progress", verdict: VERDICT })),
  );
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

async function readyHook() {
  const hook = renderHook(() => useSpeakingSession(), { wrapper });
  await waitFor(() => expect(hook.result.current.loadState).toBe("ready"));
  return hook;
}

describe("useSpeakingSession — load, format and prompt state", () => {
  it("loads prompts, defaults to shadowing, and disables Score until a take exists", async () => {
    const { result } = await readyHook();

    expect(result.current.format).toBe("shadowing");
    expect(result.current.prompt?.id).toBe("pair-1");
    expect(result.current.eyebrow).toBe("Shadowing · 1 of 2");
    expect(result.current.instruction).toBe("Listen, then shadow the tone");
    expect(result.current.progressValue).toBe(50);
    expect(result.current.announcement).toContain("Shadowing · 1 of 2: 你好");
    expect(result.current.primaryAction).toMatchObject({
      label: "Score",
      disabled: true,
      loading: false,
    });
    expect(result.current.canScore).toBe(false);
  });

  it("reads ?format=read-aloud and falls back to shadowing for an invalid value", async () => {
    route = "/speak?format=read-aloud";
    const first = await readyHook();
    expect(first.result.current.format).toBe("read-aloud");
    expect(first.result.current.eyebrow).toBe("Read aloud · 1 of 2");
    expect(first.result.current.instruction).toBe("Read aloud");

    route = "/speak?format=unknown";
    const second = await readyHook();
    expect(second.result.current.format).toBe("shadowing");
  });

  it("surfaces a load error and recovers through handleReload", async () => {
    let calls = 0;
    server.use(
      http.get(TONES_URL, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { code: "LOAD_ERROR", message: "Prompts down" },
            { status: 500 },
          );
        }
        return HttpResponse.json(POOL);
      }),
    );
    const { result } = renderHook(() => useSpeakingSession(), { wrapper });
    await waitFor(() => expect(result.current.loadState).toBe("error"));
    expect(result.current.loadError).toBe("Prompts down");

    act(() => result.current.handleReload());
    await waitFor(() => expect(result.current.loadState).toBe("ready"));
    expect(result.current.prompt?.id).toBe("pair-1");
  });
});

describe("useSpeakingSession — scoring, retry and quota", () => {
  it("stores a take, posts it with the take id as Idempotency-Key and renders the server verdict", async () => {
    const keys: Array<string | null> = [];
    let receivedPromptId: string | null = null;
    let receivedFormat: string | null = null;
    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        const form = await request.formData();
        receivedFormat = String(form.get("format"));
        receivedPromptId = String(form.get("drillId"));
        return HttpResponse.json({
          status: "in_progress",
          verdict: VERDICT,
          quotaState: "Guest attempts remaining: 2",
        });
      }),
    );
    const { result } = await readyHook();

    act(() => result.current.handleTake(makeTake("take-abc")));
    expect(result.current.canScore).toBe(true);
    expect(result.current.primaryAction).toMatchObject({ label: "Score", disabled: false });

    act(() => result.current.handleScore());
    await waitFor(() => expect(result.current.verdict).toEqual(VERDICT));
    expect(keys).toEqual(["take-abc"]);
    expect(receivedFormat).toBe("shadowing");
    expect(receivedPromptId).toBe("pair-1");
    expect(result.current.quota).toEqual({
      message: "Guest attempts remaining: 2",
      exhausted: false,
      nextStep: null,
    });
    expect(result.current.announcement).toContain(VERDICT.summary);
    expect(result.current.primaryAction.label).toBe("Next prompt");
  });

  it("guards against double submit while the score POST is in flight", async () => {
    const gate = deferred<SpeakingAttemptResponse>();
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return gate.promise.then((body) => HttpResponse.json(body));
      }),
    );
    const { result } = await readyHook();
    act(() => result.current.handleTake(makeTake()));
    act(() => result.current.handleScore());
    await waitFor(() => expect(posts).toBe(1));
    expect(result.current.evaluating).toBe(true);
    act(() => result.current.handleScore());
    expect(posts).toBe(1);
    expect(result.current.primaryAction).toMatchObject({
      label: "Score",
      disabled: true,
      loading: true,
    });

    await act(async () => {
      gate.resolve({ status: "in_progress", verdict: VERDICT });
    });
    await waitFor(() => expect(result.current.evaluating).toBe(false));
    expect(result.current.verdict).toEqual(VERDICT);
  });

  it("retries a 504 by re-submitting the same take with the same Idempotency-Key", async () => {
    const keys: Array<string | null> = [];
    server.use(
      http.post(ATTEMPTS_URL, ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        if (keys.length === 1) {
          return HttpResponse.json(
            { code: "SPEECH_API_LATENCY_EXCEEDED", message: "Failed to score the take in time" },
            { status: 504 },
          );
        }
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    const { result } = await readyHook();
    act(() => result.current.handleTake(makeTake("take-504")));
    act(() => result.current.handleScore());

    await waitFor(() =>
      expect(result.current.recorderError?.code).toBe("SPEECH_API_LATENCY_EXCEEDED"),
    );
    expect(result.current.recorderError?.message).toBe("Failed to score the take in time");
    expect(result.current.take?.takeId).toBe("take-504");
    expect(result.current.evaluating).toBe(false);

    act(() => result.current.handleRetryScoring());
    await waitFor(() => expect(result.current.verdict).toEqual(VERDICT));
    expect(keys).toEqual(["take-504", "take-504"]);
    expect(result.current.recorderError).toBeNull();
  });

  it("treats a guest self_check response as quota exhausted and disables scoring", async () => {
    const nextStep = "Come back after your daily attempts reset.";
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return HttpResponse.json({
          status: "self_check",
          nextStep,
          quotaState: "Guest daily attempts: 0 remaining",
        });
      }),
    );
    const { result } = await readyHook();
    act(() => result.current.handleTake(makeTake()));
    act(() => result.current.handleScore());

    await waitFor(() => expect(result.current.quotaExhausted).toBe(true));
    expect(result.current.quota).toEqual({
      message: "Guest daily attempts: 0 remaining",
      exhausted: true,
      nextStep,
    });
    expect(result.current.verdict).toBeNull();
    expect(result.current.canScore).toBe(false);
    expect(result.current.primaryAction).toMatchObject({ label: "Score", disabled: true });
    expect(result.current.announcement).toContain("Daily speaking attempts used");

    act(() => result.current.handleScore());
    expect(posts).toBe(1);
  });
});

describe("useSpeakingSession — prompt advance and exit", () => {
  it("advances to the next prompt, resets the take/verdict, then exits to foundations", async () => {
    const { result } = await readyHook();

    act(() => result.current.handleTake(makeTake("take-1")));
    act(() => result.current.handleScore());
    await waitFor(() => expect(result.current.verdict).toEqual(VERDICT));

    act(() => result.current.handleNext());
    expect(result.current.promptIndex).toBe(1);
    expect(result.current.prompt?.id).toBe("pair-3");
    expect(result.current.eyebrow).toBe("Shadowing · 2 of 2");
    expect(result.current.take).toBeNull();
    expect(result.current.verdict).toBeNull();
    expect(result.current.isLastPrompt).toBe(true);

    act(() => result.current.handleTake(makeTake("take-2")));
    act(() => result.current.handleScore());
    await waitFor(() => expect(result.current.verdict).toEqual(VERDICT));
    expect(result.current.primaryAction.label).toBe("Back to Learn");

    act(() => result.current.primaryAction.onClick());
    expect(lastLocation).toBe("/library/foundations");
  });

  it("handleExit navigates to foundations", async () => {
    const { result } = await readyHook();
    act(() => result.current.handleExit());
    expect(lastLocation).toBe("/library/foundations");
  });
});
