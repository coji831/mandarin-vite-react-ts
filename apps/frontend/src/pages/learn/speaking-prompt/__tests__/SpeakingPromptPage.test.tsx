/**
 * SpeakingPromptPage.test.tsx — Epic 56 / Stories 56-5, 56-6. The prompt screen with the real audio manager and
 * capture hook (fake media element, speech, microphone and recorder) and the API faked by MSW: heard and said marks,
 * Done and the log sheet, the later state, Record and Mine, the blocked microphone.
 */
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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

/** Leaves the screen and comes back through history, and shows what the current history entry carries. */
function HistoryProbe() {
  const navigate = useNavigate();
  const { state } = useLocation();
  return (
    <>
      <button type="button" onClick={() => navigate("/read")}>
        probe leave
      </button>
      <button type="button" onClick={() => navigate(-1)}>
        probe back
      </button>
      <output data-testid="entry-state">{JSON.stringify(state)}</output>
    </>
  );
}

function renderPage(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/speak" element={<SpeakingPage />} />
        <Route path="/speak/prompt" element={<SpeakingPromptPage />} />
        <Route path="/read" element={<p>read list</p>} />
      </Routes>
      <HistoryProbe />
    </>,
    { route: "/speak/prompt", auth },
  );
}

const BLOCKED = "The microphone is blocked. You can still listen and say it aloud.";

/** jsdom has no microphone: fakes for `getUserMedia`, the recorder, the audio graph and object URLs. */
function installFakeMicrophone({
  refuse,
  permission = "prompt",
  held,
}: { refuse?: string; permission?: PermissionState; held?: Promise<void> } = {}) {
  const trackStop = vi.fn();
  const recorderStop = vi.fn();
  const createObjectURL = vi.fn(() => "blob:take");
  const recorderStart = vi.fn();
  class FakeRecorder {
    state = "inactive";
    ondataavailable: ((event: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() {
      recorderStart();
      this.state = "recording";
    }
    stop() {
      recorderStop();
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["chunk"]) });
      this.onstop?.();
    }
  }
  const node = { connect: vi.fn(), disconnect: vi.fn(), getFloatTimeDomainData: vi.fn() };
  class FakeContext {
    createMediaStreamSource = () => node;
    createAnalyser = () => node;
    close = () => Promise.resolve();
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("navigator", {
    onLine: true,
    userAgent: "test",
    permissions: { query: () => Promise.resolve({ state: permission }) },
    mediaDevices: {
      getUserMedia: () =>
        refuse
          ? Promise.reject(new DOMException("no", refuse))
          : Promise.resolve(held).then(() => ({ getTracks: () => [{ stop: trackStop }] })),
    },
  });
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = vi.fn();
  return { trackStop, recorderStart, recorderStop, createObjectURL };
}

const title = (name: string) => screen.getByRole("heading", { level: 1, name });
/** The h1 behind an open sheet, which the sheet hides from the accessibility tree. */
const titleBehind = () => screen.getByRole("heading", { level: 1, hidden: true });
const closeSheet = () =>
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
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
  vi.unstubAllGlobals();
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

  it("says the audio failed when the browser voice errors, and sends nothing", async () => {
    server.use(http.post(`${BASE}/v1/tts`, () => new HttpResponse(null, { status: 500 })));
    renderPage(USER);
    press("Model");
    await waitFor(() => expect(speech.speak).toHaveBeenCalled());
    act(() => speech.emitError("synthesis-failed"));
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
  it("opens the log sheet over the hub, which keeps the finished prompt", async () => {
    renderPage(USER);
    press("Done");
    const sheet = screen.getByRole("dialog", { name: "Log speaking" });
    expect(within(sheet).getByLabelText("Minutes")).toHaveValue(5);
    expect(titleBehind()).toHaveTextContent("Speak");
    expect(await screen.findByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(screen.queryByText("叔叔阿姨好！")).toBeNull();
    expect(localStorage.getItem("speakingGuardrail.lastDonePromptId")).toBe("meet-family");
  });

  const startLink = () => screen.getByRole("link", { name: "Start prompt" });

  it("marks said, and Save logs a prompt session and shows the saved hub as its frame", async () => {
    renderPage(USER);
    press("Done");
    await waitFor(() => expect(marks).toEqual([{ promptId: "meet-family", action: "said" }]));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ sessionType: "prompt", durationMinutes: 5 });
    expect(await screen.findByText("This week: 25 of 60 minutes")).toBeInTheDocument();
    // The card keeps the finished prompt while the Saved line is on screen.
    expect(screen.getByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(startLink()).toHaveFocus();

    // "Log time" is its own session: external, and the card stays.
    press("Log time");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(logs).toHaveLength(2));
    expect(logs[1]).toMatchObject({ sessionType: "external" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Meet the family · 5 minutes")).toBeInTheDocument();

    // The next visit shows the next prompt.
    press("probe leave");
    press("probe back");
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
  });

  it("Start prompt on the saved card opens the prompt it shows, for that visit only", async () => {
    renderPage(USER);
    press("Done");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(screen.getByText("Meet the family · 5 minutes")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Start prompt" }));
    expect(title("Meet the family")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("entry-state").textContent).toBe("null"));
    expect(title("Meet the family")).toBeInTheDocument();

    // Leaving it without Done: the hub and the prompt screen are on the next prompt again.
    press("Close");
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Start prompt" }));
    expect(title("Thank a teacher")).toBeInTheDocument();
  });

  it("Done on a prompt redone from the saved card advances as usual", async () => {
    renderPage(USER);
    press("Done");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Start prompt" }));

    press("Done");
    expect(await screen.findByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(localStorage.getItem("speakingGuardrail.lastDonePromptId")).toBe("meet-family");
    closeSheet();
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
  });

  it("logs nothing when the sheet is closed, and then shows the next prompt", async () => {
    renderPage(USER);
    press("Done");
    closeSheet();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(title("Speak")).toBeInTheDocument();
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
    expect(logs).toHaveLength(0);
    await waitFor(() => expect(startLink()).toHaveFocus());

    fireEvent.click(await screen.findByRole("button", { name: "Log time" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(logs).toHaveLength(1));
    expect(logs[0]).toMatchObject({ sessionType: "external" });
  });

  const entryState = () => screen.getByTestId("entry-state").textContent;

  it("does not open the sheet again on a return through history", async () => {
    renderPage(USER);
    press("Done");
    await waitFor(() => expect(entryState()).toBe("null"));
    expect(screen.getByRole("dialog", { name: "Log speaking" })).toBeInTheDocument();

    // The probe sits outside the sheet, which hides it from the accessibility tree.
    fireEvent.click(screen.getByText("probe leave"));
    fireEvent.click(screen.getByText("probe back"));
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not bring the Saved line back on a return through history", async () => {
    renderPage(USER);
    press("Done");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    await waitFor(() => expect(entryState()).toBe("null"));
    expect(screen.getByText("Saved 5 minutes")).toBeInTheDocument();

    press("probe leave");
    press("probe back");
    expect(await screen.findByText("Thank a teacher · 5 minutes")).toBeInTheDocument();
    expect(screen.queryByText("Saved 5 minutes")).toBeNull();
  });

  it("does not bring the later state back on a return through history", async () => {
    renderPage(USER);
    press("Can't speak now");
    await waitFor(() => expect(entryState()).toBe("null"));
    expect(screen.getByText("Kept for later. Nothing counts against you.")).toBeInTheDocument();

    press("probe leave");
    press("probe back");
    expect(await screen.findByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(screen.queryByText("Kept for later. Nothing counts against you.")).toBeNull();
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

describe("SpeakingPromptPage — Record and Mine", () => {
  const button = (name: string) => screen.getByRole("button", { name });
  const record = async () => {
    press("Record");
    await screen.findByRole("button", { name: "Stop" });
  };

  it("reads Stop while recording, then Mine plays the take and nothing is sent", async () => {
    const mic = installFakeMicrophone();
    const sent: string[] = [];
    const onRequest = ({ request }: { request: Request }) => void sent.push(request.url);
    server.events.on("request:start", onRequest);
    renderPage(USER);
    expect(button("Mine")).toBeDisabled();

    await record();
    expect(button("Mine")).toBeDisabled();
    press("Stop");
    expect(button("Record")).toBeInTheDocument();
    expect(button("Mine")).toBeEnabled();
    expect(mic.trackStop).toHaveBeenCalled();

    press("Mine");
    expect(audio.elements).toHaveLength(1);
    expect(audio.last().play).toHaveBeenCalled();
    expect(mic.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(sent).toEqual([]);
    server.events.removeListener("request:start", onRequest);
  });

  it("Model during a recording ends it first, so the take does not hold the model", async () => {
    const mic = installFakeMicrophone();
    renderPage(USER);
    await record();
    press("Model");
    expect(mic.recorderStop).toHaveBeenCalled();
    expect(mic.trackStop).toHaveBeenCalled();
    expect(button("Record")).toBeInTheDocument();
    expect(button("Mine")).toBeEnabled();
    await element();
  });

  it("Model while the microphone is still opening drops that recording", async () => {
    let open = () => {};
    const mic = installFakeMicrophone({
      held: new Promise<void>((resolve) => (open = resolve)),
    });
    renderPage(USER);
    press("Record");
    press("Model");
    await act(async () => {
      open();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(mic.recorderStart).not.toHaveBeenCalled();
    expect(mic.trackStop).toHaveBeenCalled();
    expect(button("Record")).toBeInTheDocument();
  });

  it("stops the media tracks on leaving the screen", async () => {
    const mic = installFakeMicrophone();
    renderPage(USER);
    await record();
    expect(mic.trackStop).not.toHaveBeenCalled();
    press("Close");
    expect(mic.trackStop).toHaveBeenCalled();
    expect(mic.recorderStop).toHaveBeenCalled();
  });

  it("Done during a recording stops and discards it", async () => {
    const mic = installFakeMicrophone();
    renderPage(USER);
    await record();
    press("Done");
    expect(mic.trackStop).toHaveBeenCalled();
    expect(mic.recorderStop).toHaveBeenCalled();
    expect(mic.createObjectURL).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Log speaking" })).toBeInTheDocument();
  });

  it.each(["NotAllowedError", "NotFoundError"])(
    "shows the blocked screen when Record fails with %s",
    async (name) => {
      installFakeMicrophone({ refuse: name });
      renderPage(USER);
      press("Record");
      expect(await screen.findByText(BLOCKED)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Record" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Mine" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Can't speak now" })).toBeNull();
      expect(screen.queryByText("叔叔阿姨好！")).toBeNull();
      expect(button("Model")).toBeInTheDocument();

      press("Done");
      expect(screen.getByRole("dialog", { name: "Log speaking" })).toBeInTheDocument();
      expect(titleBehind()).toHaveTextContent("Speak");
    },
  );

  it("shows the blocked screen on arrival when permission is already denied", async () => {
    installFakeMicrophone({ permission: "denied" });
    renderPage(USER);
    expect(await screen.findByText(BLOCKED)).toBeInTheDocument();
  });
});

describe("SpeakingPromptPage — a model still loading", () => {
  it.each(["Done", "Close"])("does not play after %s", async (leave) => {
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    let asked = false;
    server.use(
      http.post(`${BASE}/v1/tts`, async () => {
        asked = true;
        await held;
        return HttpResponse.json({ audioUrl: "https://cdn/model.mp3" });
      }),
    );
    renderPage(USER);
    press("Model");
    await waitFor(() => expect(asked).toBe(true));
    press(leave);
    await act(async () => {
      answer();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(audio.elements).toHaveLength(0);
    expect(speech.speak).not.toHaveBeenCalled();
  });
});

describe("SpeakingPage — queued marks", () => {
  it("leaves another account's marks in their queue", async () => {
    const other = "speakingGuardrail.pendingWords.user-a";
    const theirs = JSON.stringify([{ promptId: "goodbye", action: "said" }]);
    localStorage.setItem(other, theirs);
    renderWithProviders(<SpeakingPage />, {
      route: "/speak",
      auth: {
        ...USER,
        user: { id: "user-b", email: "b@example.test" } as AuthContextValue["user"],
      },
    });
    expect(await screen.findByText("This week: 25 of 60 minutes")).toBeInTheDocument();
    fireEvent(window, new Event("online"));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(requests).toBe(0);
    expect(localStorage.getItem(other)).toBe(theirs);
  });

  const KEY = "speakingGuardrail.pendingWords.user-a";
  const queued = JSON.stringify([{ promptId: "goodbye", action: "said" }]);

  it("replays them on mount and on online", async () => {
    localStorage.setItem(KEY, queued);
    wordsStatus = 503;
    renderWithProviders(<SpeakingPage />, { route: "/speak", auth: USER });
    await waitFor(() => expect(requests).toBe(1));
    expect(localStorage.getItem(KEY)).toBe(queued);

    wordsStatus = 200;
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(localStorage.getItem(KEY)).toBe("[]"));
    expect(marks).toEqual([{ promptId: "goodbye", action: "said" }]);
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
    expect(titleBehind()).toHaveTextContent("Speak");
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(screen.getByText("This week: 5 of 60 minutes")).toBeInTheDocument();
    expect(requests).toBe(0);
    expect(logs).toHaveLength(0);
  });
});
