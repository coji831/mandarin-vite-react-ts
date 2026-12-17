/**
 * @file components/__tests__/SpeakingSurface.integration.test.tsx
 * @description RTL integration tests for the speaking practice surface at
 * `/learn/speaking` (Epic 31 Story 31-7; Testing Trophy INTEGRATION tier).
 *
 * Drives the REAL `PitchRecorder` (mocked `getUserMedia` / `AudioContext` /
 * `MediaRecorder`), the real hook and service through MSW-mocked endpoints
 * (`GET /v1/foundations/data/pinyin-tones`, `POST /v1/speaking/attempts`),
 * with `useAudioItemPlayback` mocked so explicit model-audio play can be
 * asserted without the audio engine.
 *
 * Covers the surface state matrix — populated, hover, focus-visible, active,
 * disabled, loading (evaluating), empty, error (mic denied/unavailable, scorer
 * unavailable, 504 latency retry, network), guest quota exhausted, offline and
 * edge (320px reflow, autoplay blocked, forced-colors contour classes,
 * keyboard order = visual order) — plus the a11y assertions (one page live
 * region, focus move to the prompt anchor, position in text, non-colour
 * verdict).
 *
 * Reduced-motion and forced-colors themselves are token stylesheet rules in
 * the shared components; the assertions here pin the structural guarantees
 * (no inline layout/transition style, dashed target + solid learner contour
 * classes survive, explicit play only).
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PitchVerdict } from "shared/components";
import type { PinyinTonesPool } from "features/foundations";
import { server } from "src/mocks/server";
import { SpeakingSurface } from "../SpeakingSurface";
import type { SpeakingAttemptResponse } from "../../types";

const TONES_URL = "http://localhost:3001/api/v1/foundations/data/pinyin-tones";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/speaking/attempts";

const audioState = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  stop: vi.fn(),
  isPlaying: false,
  isLoading: false,
  error: null as string | null,
}));

vi.mock("shared/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/hooks")>();
  return {
    ...actual,
    useAudioItemPlayback: () => ({
      play: audioState.play,
      pause: audioState.pause,
      stop: audioState.stop,
      status: audioState.isPlaying ? "playing" : audioState.isLoading ? "loading" : "idle",
      isPlaying: audioState.isPlaying,
      isLoading: audioState.isLoading,
      error: audioState.error,
    }),
  };
});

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

const FAIL_VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 3, verdict: "pass", label: "ní" },
    { index: 1, tone: 3, verdict: "fail", label: "hǎo" },
  ],
  summary: "One syllable drifted from the target contour.",
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

let getUserMediaMock: ReturnType<typeof vi.fn>;
let audioSignal: "tone" | "silence" = "tone";

function installAudioMocks() {
  const stream = { getTracks: () => [{ stop: vi.fn() }] } as unknown as MediaStream;
  getUserMediaMock = vi.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: getUserMediaMock },
  });

  const analyser = {
    fftSize: 2048,
    getFloatTimeDomainData: (frame: Float32Array) => {
      if (audioSignal === "silence") {
        frame.fill(0);
        return;
      }
      for (let i = 0; i < frame.length; i += 1) {
        frame[i] = Math.sin((2 * Math.PI * 220 * i) / 44100);
      }
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const context = {
    sampleRate: 44100,
    createMediaStreamSource: () => source,
    createAnalyser: () => analyser,
    close: vi.fn().mockResolvedValue(undefined),
  };
  class FakeAudioContext {
    constructor() {
      return context as unknown as AudioContext;
    }
  }
  Object.defineProperty(window, "AudioContext", {
    configurable: true,
    value: FakeAudioContext,
  });

  class FakeMediaRecorder {
    state: "inactive" | "recording" = "inactive";
    mimeType = "audio/webm";
    ondataavailable: ((event: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["audio-bytes"], { type: "audio/webm" }) });
      this.onstop?.();
    }
  }
  Object.defineProperty(globalThis, "MediaRecorder", {
    configurable: true,
    value: FakeMediaRecorder,
  });
}

let lastPathname = "";
function LocationProbe() {
  const location = useLocation();
  lastPathname = location.pathname;
  return null;
}

function renderSurface(route = "/learn/speaking") {
  lastPathname = "";
  return render(
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe />
      <SpeakingSurface />
    </MemoryRouter>,
  );
}

type TestUser = ReturnType<typeof userEvent.setup>;

async function recordTake(user: TestUser, waitMs = 0) {
  await user.click(screen.getByRole("button", { name: "Record" }));
  await screen.findByRole("button", { name: "Stop recording" });
  if (waitMs > 0) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    });
  }
  await user.click(screen.getByRole("button", { name: "Stop recording" }));
}

function pageStatusRegion(): HTMLElement {
  const matches = screen
    .getAllByRole("status")
    .filter(
      (node) =>
        (node.textContent ?? "").includes("Shadowing") ||
        (node.textContent ?? "").includes("Read aloud"),
    );
  expect(matches.length).toBeGreaterThan(0);
  return matches[0];
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  audioSignal = "tone";
  audioState.play.mockClear();
  audioState.stop.mockClear();
  audioState.isPlaying = false;
  audioState.isLoading = false;
  audioState.error = null;
  localStorage.clear();
  installAudioMocks();
  server.use(
    http.get(TONES_URL, () => HttpResponse.json(POOL)),
    http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "in_progress", verdict: VERDICT })),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("SpeakingSurface — populated, hover, active and focus-visible", () => {
  it("populated: renders the detail page anatomy, prompt metadata and disabled Score", async () => {
    const { container } = renderSurface();

    expect(await screen.findByRole("heading", { level: 1, name: "你好" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("Shadowing · 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Listen, then shadow the tone")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Speaking practice progress" })).toHaveAttribute(
      "aria-valuenow",
      "50",
    );

    // Page anatomy: PageShell detail → PageStack → sections; no page grid / max-width.
    expect(container.querySelector(".page-shell--detail")).not.toBeNull();
    expect(container.querySelector(".page-stack")).not.toBeNull();
    expect(container.querySelector(".page-grid")).toBeNull();
    expect(container.querySelector("[style*='max-width']")).toBeNull();

    // Metadata row: Badges, non-interactive syllable Chips, explicit model-audio icon Button.
    expect(screen.getByText("Shadowing")).toBeInTheDocument();
    expect(screen.getByText("3+3")).toBeInTheDocument();
    const syllable = screen.getByText("ní");
    expect(syllable.tagName).toBe("SPAN");
    expect(syllable).not.toHaveAttribute("aria-pressed");
    expect(screen.queryByRole("button", { name: "ní" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play model audio: 你好" })).toBeInTheDocument();

    // PitchRecorder empty state (no recording yet).
    expect(
      screen.getByText("Record your voice to compare your pitch with the target contour."),
    ).toBeInTheDocument();

    // One primary CTA in CompletionSlot (last child); Score disabled until a take exists.
    const completion = screen.getByRole("group", { name: "Next step" });
    expect(completion).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back to Learn" })).toBeEnabled();

    // Page live region announces the prompt position + instruction; no focus on mount.
    const status = pageStatusRegion();
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-atomic", "true");
    expect(status.textContent).toContain("Shadowing · 1 of 2: 你好");
    expect(document.activeElement?.tagName).not.toBe("SPAN");
  });

  it("hover: controls stay operable and model audio is explicit play, never autoplay", async () => {
    const user = userEvent.setup();
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });

    // Never autoplay.
    expect(audioState.play).not.toHaveBeenCalled();

    const audioButton = screen.getByRole("button", { name: "Play model audio: 你好" });
    await user.hover(audioButton);
    expect(audioButton).toBeEnabled();
    await user.click(audioButton);
    expect(audioState.play).toHaveBeenCalledTimes(1);
    expect(audioState.play).toHaveBeenCalledWith("你好", { textIsChinese: true });

    const score = screen.getByRole("button", { name: "Score" });
    await user.hover(score);
    expect(score).toBeDisabled();
    await user.hover(screen.getByRole("button", { name: "Back to Learn" }));
    expect(screen.getByRole("button", { name: "Back to Learn" })).toBeEnabled();
  });

  it("active/recording: Record → Stop produces one take and enables Score", async () => {
    const user = userEvent.setup();
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });

    await user.click(screen.getByRole("button", { name: "Record" }));
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });
    expect(await screen.findByRole("button", { name: "Stop recording" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Stop recording" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Score" })).toBeEnabled());
    // Recording a take does not auto-submit; the Score CTA owns the submit.
    expect(posts).toBe(0);
    expect(screen.getByRole("button", { name: "Record again" })).toBeInTheDocument();
  });

  it("focus-visible: after scoring, focus moves to the sr-only prompt anchor and the verdict is announced", async () => {
    const user = userEvent.setup();
    let receivedFormat: string | null = null;
    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        const form = await request.formData();
        receivedFormat = String(form.get("format"));
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    const feedback = await screen.findByRole("group", { name: "Server score feedback" });
    expect(feedback).toHaveTextContent(VERDICT.summary);
    expect(receivedFormat).toBe("shadowing");

    await waitFor(() =>
      expect(document.activeElement?.textContent ?? "").toContain(VERDICT.summary),
    );
    expect(document.activeElement).toHaveAttribute("tabindex", "-1");
    expect(document.activeElement?.className).toContain("sr-only");
    expect(pageStatusRegion()).toHaveTextContent(VERDICT.summary);
  });
});

describe("SpeakingSurface — route/prompt loading, loading (evaluating), disabled and score feedback", () => {
  it("loading: renders LoadingScreen while the prompt list is in flight", async () => {
    const gate = deferred<PinyinTonesPool>();
    server.use(http.get(TONES_URL, () => gate.promise.then((body) => HttpResponse.json(body))));
    renderSurface();

    expect(screen.getByText("Loading speaking practice…")).toBeInTheDocument();
    await act(async () => {
      gate.resolve(POOL);
    });
    expect(await screen.findByRole("heading", { level: 1, name: "你好" })).toBeInTheDocument();
  });

  it("error: a failed prompt load shows ErrorScreen with retry (never a score)", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(TONES_URL, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { code: "LOAD_ERROR", message: "Prompts are unavailable" },
            { status: 500 },
          );
        }
        return HttpResponse.json(POOL);
      }),
    );
    renderSurface();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Couldn't load speaking practice" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Prompts are unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try Again" }));
    expect(await screen.findByRole("heading", { level: 1, name: "你好" })).toBeInTheDocument();
  });

  it("loading/evaluating: Score is loading + disabled with 'Scoring…' in flight; double submit guarded", async () => {
    const user = userEvent.setup();
    const gate = deferred<SpeakingAttemptResponse>();
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return gate.promise.then((body) => HttpResponse.json(body));
      }),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);

    await user.click(screen.getByRole("button", { name: "Score" }));
    expect(posts).toBe(1);
    const scoreButton = screen.getByRole("button", { name: "Score" });
    expect(scoreButton).toBeDisabled();
    expect(scoreButton).toHaveAttribute("aria-busy", "true");
    // Just one POST: clicking the loading primary cannot double-submit.
    await user.click(scoreButton);
    expect(posts).toBe(1);
    expect(pageStatusRegion()).toHaveTextContent("Scoring…");
    expect(screen.getAllByText("Scoring…").length).toBeGreaterThan(0);

    await act(async () => {
      gate.resolve({ status: "in_progress", verdict: VERDICT });
    });
    await screen.findByRole("group", { name: "Server score feedback" });
    expect(posts).toBe(1);
    expect(screen.getByRole("button", { name: "Next prompt" })).toBeEnabled();
  });

  it("score feedback: renders server state only (pass/fail box, icon, text, per-syllable chips)", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json({ status: "in_progress", verdict: FAIL_VERDICT }),
      ),
    );
    const { container } = renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    const feedback = await screen.findByRole("group", { name: "Server score feedback" });
    expect(feedback).toHaveTextContent(FAIL_VERDICT.summary);
    // Never colour alone: icon + text per syllable; failing items named.
    expect(feedback.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("ní — Pass")).toBeInTheDocument();
    expect(screen.getByText("hǎo — Needs work")).toBeInTheDocument();
    expect(screen.getByText("Needs work: hǎo")).toBeInTheDocument();
    expect(container.querySelector(".pitch-recorder__verdict")).toBeNull();
  });

  it("guest scored attempt renders the server quota/attempt state as text (no client counter)", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json({
          status: "in_progress",
          verdict: VERDICT,
          quotaState: "Guest attempts remaining: 2",
        }),
      ),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    await screen.findByRole("group", { name: "Server score feedback" });
    expect(withinGroup("Next step").textContent ?? "").toContain("Guest attempts remaining: 2");
  });

  it("focus + prompt advance: Next prompt resets the take, moves focus, then the last prompt exits", async () => {
    const user = userEvent.setup();
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));
    await screen.findByRole("group", { name: "Server score feedback" });

    await user.click(screen.getByRole("button", { name: "Next prompt" }));
    expect(await screen.findByRole("heading", { level: 1, name: "老师" })).toBeInTheDocument();
    expect(screen.getByText("Shadowing · 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(document.activeElement?.textContent ?? "").toContain("Shadowing · 2 of 2"),
    );

    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));
    await screen.findByRole("group", { name: "Server score feedback" });
    await user.click(screen.getByRole("button", { name: "Back to Learn" }));
    expect(lastPathname).toBe("/learn");
  });

  it("format read-aloud: ?format=read-aloud renders the A2 copy", async () => {
    renderSurface("/learn/speaking?format=read-aloud");
    expect(await screen.findByRole("heading", { level: 1, name: "你好" })).toBeInTheDocument();
    expect(screen.getByText("Read aloud · 1 of 2")).toBeInTheDocument();
    expect(screen.getByText("Read aloud", { selector: "p" })).toBeInTheDocument();
  });
});

describe("SpeakingSurface — empty, error, guest quota, offline and edge", () => {
  it("empty: no prompts shows Empty with an action and Back to Learn primary; Check again reloads", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(TONES_URL, () => {
        calls += 1;
        return HttpResponse.json(calls === 1 ? { ...POOL, tonePairs: [] } : POOL);
      }),
    );
    renderSurface();

    expect(await screen.findByText("No speaking prompts available")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Shadowing" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to Learn" })).toBeInTheDocument();
    expect(pageStatusRegion()).toHaveTextContent("No speaking prompts available");

    await user.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByRole("heading", { level: 1, name: "你好" })).toBeInTheDocument();
  });

  it("empty: no F0 detected shows text guidance", async () => {
    const user = userEvent.setup();
    audioSignal = "silence";
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });

    await recordTake(user, 140);
    expect(
      await screen.findByText("We couldn't hear a clear pitch — try again closer to the mic."),
    ).toBeInTheDocument();
  });

  it("error: mic permission denied and mic unavailable show recorder guidance and make no POST", async () => {
    const user = userEvent.setup();
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    getUserMediaMock.mockRejectedValueOnce({ name: "NotAllowedError" });
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });

    await user.click(screen.getByRole("button", { name: "Record" }));
    expect(await screen.findByText("Microphone access is blocked")).toBeInTheDocument();
    expect(
      screen.getByText("Microphone permission was denied. Allow microphone access and try again."),
    ).toBeInTheDocument();

    getUserMediaMock.mockRejectedValueOnce({ name: "NotFoundError" });
    await user.click(screen.getByRole("button", { name: "Try recording again" }));
    expect(await screen.findByText("No microphone available")).toBeInTheDocument();
    expect(posts).toBe(0);
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();
  });

  it("error: 504 SPEECH_API_LATENCY_EXCEEDED renders the retry fallback and resends the same take + key", async () => {
    const user = userEvent.setup();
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
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    expect(await screen.findByText("Scoring timed out")).toBeInTheDocument();
    expect(screen.getByText("Failed to score the take in time")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();
    // Take is kept for the retry; Score is enabled again.
    expect(screen.getByRole("button", { name: "Score" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Retry scoring" }));
    await screen.findByRole("group", { name: "Server score feedback" });
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[0]).toBe(keys[1]);
    expect(screen.queryByText("Scoring timed out")).not.toBeInTheDocument();
  });

  it("error: scorer unavailable (503) never renders a score or pass; retry reuses the same key", async () => {
    const user = userEvent.setup();
    const keys: Array<string | null> = [];
    server.use(
      http.post(ATTEMPTS_URL, ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        if (keys.length === 1) {
          return HttpResponse.json(
            { code: "SCORER_UNAVAILABLE", message: "Scorer is down for maintenance" },
            { status: 503 },
          );
        }
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    expect(await screen.findByText("Scorer is down for maintenance")).toBeInTheDocument();
    expect(screen.getByText("Scoring is unavailable")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Score" }));
    await screen.findByRole("group", { name: "Server score feedback" });
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("guest quota exhausted: server state as text, scoring + recording disabled, Empty action next step, no GuestUpsell", async () => {
    const user = userEvent.setup();
    const nextStep = "Come back after your daily attempts reset.";
    server.use(
      http.post(ATTEMPTS_URL, () =>
        HttpResponse.json({
          status: "self_check",
          nextStep,
          quotaState: "Guest daily attempts: 0 remaining",
        }),
      ),
    );
    const { container } = renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    expect(await screen.findByText("Daily speaking attempts used")).toBeInTheDocument();
    expect(screen.getByText("Guest daily attempts: 0 remaining")).toBeInTheDocument();
    expect(screen.getByText(nextStep)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Record again" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back to Learn" })).toBeEnabled();
    expect(container.querySelector(".guest-upsell")).toBeNull();
    expect(screen.queryByText(/sign in|create an account|upgrade/i)).not.toBeInTheDocument();
    expect(pageStatusRegion()).toHaveTextContent("Daily speaking attempts used");
  });

  it("offline: no false score, retry same key, discard drops the take, nothing cached", async () => {
    const user = userEvent.setup();
    const keys: Array<string | null> = [];
    let online = false;
    server.use(
      http.post(ATTEMPTS_URL, ({ request }) => {
        keys.push(request.headers.get("Idempotency-Key"));
        if (!online) return HttpResponse.error();
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );
    renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));

    expect(await screen.findByText("Connection problem")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();
    expect(localStorage.length).toBe(0);

    // Retry the same take (Score) while still offline → same Idempotency-Key.
    await user.click(screen.getByRole("button", { name: "Score" }));
    await waitFor(() => expect(keys).toHaveLength(2));
    expect(keys[0]).toBe(keys[1]);
    expect(screen.queryByRole("group", { name: "Server score feedback" })).not.toBeInTheDocument();

    // Discard drops the take (ephemeral audio, nothing cached) and locks Score.
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(screen.getByRole("button", { name: "Score" })).toBeDisabled();
    expect(
      screen.getByText("Record your voice to compare your pitch with the target contour."),
    ).toBeInTheDocument();

    // A fresh take online scores normally with a new key.
    online = true;
    await recordTake(user, 120);
    await user.click(screen.getByRole("button", { name: "Score" }));
    await screen.findByRole("group", { name: "Server score feedback" });
    expect(keys).toHaveLength(3);
    expect(keys[2]).not.toBe(keys[0]);
    expect(localStorage.length).toBe(0);
  });

  it("edge: no inline layout/transition styles, 320px-safe shell, contour classes, autoplay blocked copy, keyboard order = visual order", async () => {
    audioState.error = "Audio play blocked";
    const user = userEvent.setup();
    const { container } = renderSurface();
    await screen.findByRole("heading", { level: 1, name: "你好" });

    // No feature CSS / inline layout: PageShell owns the detail measure.
    expect(container.querySelector(".page-shell--detail")).not.toBeNull();
    expect(container.querySelector("[style*='max-width']")).toBeNull();
    expect(container.querySelector("[style*='transition']")).toBeNull();
    // Target contour is dashed via its component class (forced-colors survival).
    const target = container.querySelector(".pitch-recorder__contour-target");
    expect(target).not.toBeNull();
    expect(target?.getAttribute("d")?.length ?? 0).toBeGreaterThan(0);

    // Autoplay blocked: the surface shows text guidance and never calls play itself.
    expect(screen.getByText("Audio could not start. Press play to try again.")).toBeInTheDocument();
    expect(audioState.play).not.toHaveBeenCalled();

    // Keyboard order = visual order: metadata audio → recorder → CompletionSlot.
    const buttonNames = Array.from(container.querySelectorAll("button")).map(
      (button) => button.getAttribute("aria-label") ?? button.textContent?.trim() ?? "",
    );
    expect(buttonNames.slice(0, 4)).toEqual([
      "Play model audio: 你好",
      "Record",
      "Score",
      "Back to Learn",
    ]);
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Play model audio: 你好" }),
    );
  });
});

function withinGroup(name: string): HTMLElement {
  return screen.getByRole("group", { name });
}
