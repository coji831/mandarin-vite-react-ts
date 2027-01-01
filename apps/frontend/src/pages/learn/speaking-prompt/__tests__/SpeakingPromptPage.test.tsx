/**
 * SpeakingPromptPage.test.tsx — Epic 56 / Story 56-5. The prompt screen with the real audio manager (fake media
 * element and speech) and the API faked by MSW: heard and said marks, Done and the log sheet, the later state.
 */
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { SpeakingLogRequest, SpeakingWordsRequest } from "@mandarin/shared-types";
import type { AuthContextValue } from "features/auth";
import { getAudioManager, wordAudioCache } from "shared/audio";
import {
  installFakeAudio,
  installFakeSpeechSynthesis,
  type FakeSpeechSynthesis,
  type InstalledFakeAudio,
} from "shared/audio/__tests__/helpers";
import { useAudioStore } from "shared/store";
import { server } from "src/mocks/server";
import { renderWithProviders } from "src/test-utils";
import { SpeakingPage } from "../../speaking/SpeakingPage";
import { SpeakingPromptPage } from "../SpeakingPromptPage";

const BASE = "http://localhost:3001/api";
const WORDS_URL = `${BASE}${ROUTE_PATTERNS.speakingWords}`;

const USER: Partial<AuthContextValue> = {
  isAuthenticated: true,
  isLoading: false,
  user: { id: "user-a", email: "a@example.test" } as AuthContextValue["user"],
};
const GUEST: Partial<AuthContextValue> = { isAuthenticated: false, isLoading: false, user: null };

let marks: SpeakingWordsRequest[] = [];
let logs: SpeakingLogRequest[] = [];
let wordsStatus = 200;
let requests = 0;
let audio: InstalledFakeAudio;
let speech: FakeSpeechSynthesis;

const handlers = () => [
  http.post(`${BASE}/v1/tts`, () => HttpResponse.json({ audioUrl: "https://cdn/model.mp3" })),
  http.post(WORDS_URL, async ({ request }) => {
    requests += 1;
    const body = (await request.json()) as SpeakingWordsRequest;
    if (wordsStatus >= 400) return HttpResponse.json({ code: "X" }, { status: wordsStatus });
    marks.push(body);
    return HttpResponse.json({ ...body, wordCount: 3 });
  }),
  http.post(`${BASE}${ROUTE_PATTERNS.speakingLog}`, async ({ request }) => {
    const body = (await request.json()) as SpeakingLogRequest;
    logs.push(body);
    return HttpResponse.json({ id: "row", ...body, isoWeekKey: "2027-W01", replayed: false });
  }),
  http.get(`${BASE}${ROUTE_PATTERNS.speakingStatus}`, () =>
    HttpResponse.json({
      isoWeekKey: "2027-W01",
      weekMinutes: 25,
      targetMinutes: 60,
      consecutiveZeroWeeks: 0,
      guardrailActive: false,
      belowPace: false,
      paceMinutes: 30,
      tutorLinks: [],
    }),
  ),
];

function renderPage(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/speak" element={<SpeakingPage />} />
      <Route path="/speak/prompt" element={<SpeakingPromptPage />} />
      <Route path="/read" element={<p>read list</p>} />
    </Routes>,
    { route: "/speak/prompt", auth },
  );
}

const title = (name: string) => screen.getByRole("heading", { level: 1, name });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const element = () =>
  waitFor(() => {
    expect(audio.elements.length).toBeGreaterThan(0);
    return audio.last();
  });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  marks = [];
  logs = [];
  wordsStatus = 200;
  requests = 0;
  audio = installFakeAudio();
  speech = installFakeSpeechSynthesis();
  server.use(...handlers());
});
afterEach(() => {
  server.resetHandlers();
  getAudioManager().dispose();
  useAudioStore.setState(useAudioStore.getInitialState());
  wordAudioCache.clear();
  audio.restore();
  speech.restore();
});
afterAll(() => server.close());

describe("SpeakingPromptPage — Model", () => {
  it("sends heard once, when sound starts", async () => {
    renderPage(USER);
    expect(title("Meet the family")).toBeInTheDocument();
    expect(screen.getByText("叔叔阿姨好！")).toHaveAttribute("lang", "zh-Hans");

    press("Model");
    const first = await element();
    expect(marks).toEqual([]);
    act(() => first.emitPlaying());
    await waitFor(() => expect(marks).toEqual([{ promptId: "meet-family", action: "heard" }]));

    press("Model");
    await waitFor(() => expect(audio.elements).toHaveLength(2));
    act(() => audio.last().emitPlaying());
    expect(requests).toBe(1);
  });

  it("sends heard when the browser voice starts", async () => {
    server.use(http.post(`${BASE}/v1/tts`, () => new HttpResponse(null, { status: 500 })));
    renderPage(USER);
    press("Model");
    await waitFor(() => expect(speech.speak).toHaveBeenCalled());
    act(() => {
      speech.lastUtterance()!.onstart?.({} as SpeechSynthesisEvent);
    });
    await waitFor(() => expect(marks).toHaveLength(1));
  });

  it("says the audio failed and sends nothing", async () => {
    renderPage(USER);
    press("Model");
    const el = await element();
    act(() => el.emitError());
    expect(await screen.findByText("The model audio could not be played.")).toBeInTheDocument();
    expect(requests).toBe(0);
  });

  it("keeps a failed mark and replays it on online", async () => {
    wordsStatus = 503;
    renderPage(USER);
    press("Done");
    await waitFor(() =>
      expect(localStorage.getItem("speakingGuardrail.pendingWords.user-a")).toContain("said"),
    );
    wordsStatus = 200;
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(marks).toEqual([{ promptId: "meet-family", action: "said" }]));
    await waitFor(() =>
      expect(localStorage.getItem("speakingGuardrail.pendingWords.user-a")).toBe("[]"),
    );
  });

  it("replays a queued mark on mount and drops one the server rejects", async () => {
    localStorage.setItem(
      "speakingGuardrail.pendingWords.user-a",
      JSON.stringify([{ promptId: "goodbye", action: "said" }]),
    );
    wordsStatus = 400;
    renderPage(USER);
    await waitFor(() =>
      expect(localStorage.getItem("speakingGuardrail.pendingWords.user-a")).toBe("[]"),
    );
    expect(requests).toBe(1);
  });
});

describe("SpeakingPromptPage — Done and later", () => {
  it("marks said, moves on, and Save logs a prompt session shown on /speak", async () => {
    renderPage(USER);
    press("Done");
    const sheet = screen.getByRole("dialog", { name: "Log speaking" });
    expect(within(sheet).getByLabelText("Minutes")).toHaveValue(5);
    expect(screen.getByText("谢谢老师！")).toBeInTheDocument();
    await waitFor(() => expect(marks).toEqual([{ promptId: "meet-family", action: "said" }]));

    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ sessionType: "prompt", durationMinutes: 5 });
    expect(await screen.findByText("This week: 25 of 60 minutes")).toBeInTheDocument();
    expect(screen.getByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
  });

  it("logs nothing when the sheet is closed, and stays on the next prompt", () => {
    renderPage(USER);
    press("Done");
    const sheet = screen.getByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(title("Thank a teacher")).toBeInTheDocument();
    expect(logs).toHaveLength(0);
  });

  it("wraps to the first prompt, and starts there for an unknown stored id", () => {
    localStorage.setItem("speakingGuardrail.lastDonePromptId", "who-you-are");
    const first = renderPage(USER);
    expect(title("Meet the family")).toBeInTheDocument();
    first.unmount();
    localStorage.setItem("speakingGuardrail.lastDonePromptId", "gone");
    renderPage(USER);
    expect(title("Meet the family")).toBeInTheDocument();
  });

  it("Can't speak now shows the later state, keeps the prompt and counts nothing", () => {
    renderPage(USER);
    press("Can't speak now");
    expect(title("Speak")).toBeInTheDocument();
    expect(screen.getByText("Kept for later. Nothing counts against you.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read something" })).toHaveAttribute("href", "/read");
    fireEvent.click(screen.getByRole("link", { name: "Back to Speak" }));
    expect(screen.queryByText("Kept for later. Nothing counts against you.")).toBeNull();
    expect(localStorage.getItem("speakingGuardrail.lastDonePromptId")).toBeNull();
    expect(requests).toBe(0);
    expect(logs).toHaveLength(0);
  });

  it("Close goes to /speak without moving on", async () => {
    renderPage(USER);
    press("Close");
    expect(await screen.findByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(requests).toBe(0);
  });

  it("keeps the title while the sign-in state resolves", () => {
    renderPage({ ...USER, isLoading: true });
    expect(title("Meet the family")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });
});

describe("SpeakingPromptPage — guest", () => {
  it("sends no word mark and saves the minutes to the device", async () => {
    renderPage(GUEST);
    press("Model");
    const el = await element();
    act(() => el.emitPlaying());
    press("Done");
    const sheet = screen.getByRole("dialog", { name: "Log speaking" });
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(screen.getByText("This week: 5 of 60 minutes")).toBeInTheDocument();
    expect(requests).toBe(0);
    expect(logs).toHaveLength(0);
  });
});
