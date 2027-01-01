/**
 * @file components/__tests__/TodayView.test.tsx
 * @description Integration test for the signed-in Today screen: the everyday and HSK views, the focus toggle, the plan
 *   card and the Start route (Epic 51 / Story 51-4), and the loading, error, offline and done states (Story 51-5).
 *   Data comes through MSW; navigation through a memory router.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { server } from "src/mocks/server";
import { TodayView } from "../TodayView";
import {
  DONE_TITLE,
  ERROR_TITLE,
  LOADING_TITLE,
  NOTE_FOCUS_LABEL,
  NOTE_FOCUS_TITLE,
  NOTE_LISTENING_LABEL,
  NOTE_LISTENING_TITLE,
  OFFLINE_TITLE,
} from "../../constants/copy";

const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";
const FOCUS_URL = "http://localhost:3001/api/v1/preferences/focus";
const SESSION_RUN_URL = "http://localhost:3001/api/v1/session/run";
const FIRST_RUN_URL = "http://localhost:3001/api/v1/preferences/first-run";
const SPEAKING_STATUS_URL = "http://localhost:3001/api/v1/speaking/status";
const SPEAKING_LINE = "Speaking this week: 20 of 60 minutes";
const NO_SKIPS = { startSkipped: false, toneCheckSkipped: false };

/** The stored skipped steps the first-run GET returns; a test changes it to model a save or a finished practice. */
let storedFirstRun = NO_SKIPS;

const STEP_LIST = {
  success: true,
  data: {
    steps: [
      { kind: "review_due", count: 14, estimateMinutes: 8 },
      { kind: "new_words", count: 4, estimateMinutes: 4 },
    ],
    totalEstimateMinutes: 12,
    newWordsLeft: 120,
    dueTomorrow: 10,
    daysSinceLastActivity: 0,
  },
};

vi.mock("features/auth", () => ({ useAuth: () => ({ user: null }) }));

function renderToday(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<TodayView />} />
        <Route path="/session" element={<h1>Session run</h1>} />
        <Route path="/speak" element={<h1>Speak</h1>} />
        <Route path="/write" element={<h1>Write</h1>} />
        <Route path="/test/mock" element={<h1>Mock exam</h1>} />
        <Route path="/hsk" element={<h1>HSK words</h1>} />
        <Route path="/hsk/grammar" element={<h1>Grammar by level</h1>} />
        <Route path="/read" element={<h1>Read</h1>} />
        <Route path="/start" element={<h1>Learning goal</h1>} />
        <Route path="/start/tone" element={<h1>Listening practice page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
beforeEach(() => {
  storedFirstRun = NO_SKIPS;
  server.use(
    http.get(SESSION_RUN_URL, () => HttpResponse.json({ success: true, data: { run: null } })),
    http.get(FIRST_RUN_URL, () => HttpResponse.json(storedFirstRun)),
    http.get(SPEAKING_STATUS_URL, () => HttpResponse.json({ weekMinutes: 20, targetMinutes: 60 })),
  );
});

describe("TodayView", () => {
  it("shows the everyday view with the plan card and the speaking button", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    expect(screen.getByText("Review 18 words · Use 1 word")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practise speaking" })).toBeInTheDocument();
    expect(await screen.findByText(SPEAKING_LINE)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "HSK shortcuts" })).toBeNull();
  });

  // Story 56-7: without a status there is no card, only the button.
  it.each([
    ["is still loading", () => new Promise<never>(() => undefined)],
    ["failed to load", () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })],
  ])("shows only Practise speaking while the speaking status %s", async (_name, respond) => {
    const user = userEvent.setup();
    let answered = false;
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(SPEAKING_STATUS_URL, () => {
        answered = true;
        return respond();
      }),
    );

    renderToday();
    await screen.findByRole("heading", { name: "About 12 minutes" });
    await waitFor(() => expect(answered).toBe(true));

    expect(screen.queryByText(/Speaking this week/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Practise speaking" }));
    expect(await screen.findByRole("heading", { name: "Speak" })).toBeInTheDocument();
  });

  it("marks the focus toggle with aria-pressed and switches to the HSK view", async () => {
    const user = userEvent.setup();
    let saved: unknown = null;
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.put(FOCUS_URL, async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({ success: true, data: { focus: "hsk" } });
      }),
    );

    renderToday();
    await screen.findByRole("heading", { name: "About 12 minutes" });
    expect(screen.getByRole("button", { name: "Everyday" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "HSK" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "HSK" })).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByRole("button", { name: "Everyday" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(saved).toEqual({ focus: "hsk" });
    expect(screen.getByRole("heading", { name: "HSK shortcuts" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Practise speaking" })).toBeNull();
  });

  it("links the HSK shortcuts to the epic 55 pages", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "hsk" } })),
    );

    renderToday();
    await screen.findByRole("heading", { name: "HSK shortcuts" });

    await user.click(screen.getByRole("button", { name: "Mock exam" }));
    expect(await screen.findByRole("heading", { name: "Mock exam" })).toBeInTheDocument();
  });

  it("sends the Grammar shortcut to the HSK grammar page", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "hsk" } })),
    );

    renderToday();
    await screen.findByRole("heading", { name: "HSK shortcuts" });

    await user.click(screen.getByRole("button", { name: "Grammar" }));
    expect(await screen.findByRole("heading", { name: "Grammar by level" })).toBeInTheDocument();
  });

  it("starts the run at /session from the full-width Start", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();
    await screen.findByRole("heading", { name: "About 12 minutes" });

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(await screen.findByRole("heading", { name: "Session run" })).toBeInTheDocument();
  });

  it("shows the error screen with Try again when the step list fails", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByText(ERROR_TITLE)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Read something" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    expect(screen.queryByRole("heading", { name: /About/ })).toBeNull();
  });

  it("reloads the step list from Try again and shows the everyday view when it succeeds", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(DAILY_STEPS_URL, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })
          : HttpResponse.json(STEP_LIST);
      }),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
    expect(calls).toBe(2);
    expect(screen.queryByText(ERROR_TITLE)).toBeNull();
  });

  it("goes to Read something from the error screen", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();
    await user.click(await screen.findByRole("button", { name: "Read something" }));

    expect(await screen.findByRole("heading", { name: "Read" })).toBeInTheDocument();
  });

  it("shows the loading notice while the step list is in flight", () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => new Promise<never>(() => undefined)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(screen.getByText(LOADING_TITLE)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
  });

  it("shows the offline notice above the plan card and keeps Start when the device is offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByText(OFFLINE_TITLE)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Focus" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Practise speaking" })).toBeNull();
    expect(screen.queryByText(ERROR_TITLE)).toBeNull();
  });

  it("shows the done card with no run counts when nothing is due and no run has happened", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({ success: true, data: { steps: [], totalEstimateMinutes: 0 } }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByRole("heading", { name: DONE_TITLE })).toBeInTheDocument();
    expect(screen.queryByText(/reviewed|moved up|next review/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Practise speaking" }));
    expect(await screen.findByRole("heading", { name: "Speak" })).toBeInTheDocument();
  });

  it("offers a small session after three days away", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({
          success: true,
          data: { ...STEP_LIST.data, daysSinceLastActivity: 3 },
        }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByRole("button", { name: "Start small" })).toBeInTheDocument();
    expect(screen.getByText("Review 8 words")).toBeInTheDocument();
  });

  // Story 51-9: a saved run shows the resume screen; "Continue session" resumes it at /session.
  it("shows the resume screen with the parts left when a run is saved, and Continue goes to the run", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(SESSION_RUN_URL, () =>
        HttpResponse.json({
          success: true,
          data: {
            run: {
              itemIndex: 0,
              step: "front",
              state: null,
              updatedAt: new Date().toISOString(),
            },
          },
        }),
      ),
    );

    renderToday();

    expect(await screen.findByText("Your session is saved")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    expect(screen.getByText("Review, reading, one sentence")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Practise speaking" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Continue session" }));
    expect(screen.getByRole("heading", { level: 1, name: "Session run" })).toBeInTheDocument();
  });

  it("Read something on the resume screen goes to the reader", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(SESSION_RUN_URL, () =>
        HttpResponse.json({
          success: true,
          data: { run: { itemIndex: 3, step: "sentence", updatedAt: new Date().toISOString() } },
        }),
      ),
    );

    renderToday();

    await user.click(await screen.findByRole("button", { name: "Read something" }));
    expect(screen.getByRole("heading", { level: 1, name: "Read" })).toBeInTheDocument();
  });

  it("a saved run that cannot be read leaves the plan on screen", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(SESSION_RUN_URL, () => HttpResponse.json({ success: false }, { status: 500 })),
    );

    renderToday();

    expect(await screen.findByRole("button", { name: "Practise speaking" })).toBeInTheDocument();
    expect(screen.queryByText("Your session is saved")).toBeNull();
  });

  // Story 52-7: the skipped-step notes on the plan view.
  describe("skipped-step notes", () => {
    function serveStepsAndFocus(focus: "everyday" | "hsk" = "everyday") {
      server.use(
        http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
        http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus } })),
      );
    }

    it("shows the focus note after the start question was skipped, with no focus toggle", async () => {
      const user = userEvent.setup();
      storedFirstRun = { startSkipped: true, toneCheckSkipped: false };
      serveStepsAndFocus();

      renderToday();

      expect(await screen.findByText(NOTE_FOCUS_TITLE)).toBeInTheDocument();
      expect(screen.queryByRole("group", { name: "Focus" })).toBeNull();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
      await user.click(screen.getByRole("button", { name: NOTE_FOCUS_LABEL }));
      expect(await screen.findByRole("heading", { name: "Learning goal" })).toBeInTheDocument();
    });

    it("shows the listening note after the tone step was skipped, beside the focus toggle", async () => {
      const user = userEvent.setup();
      storedFirstRun = { startSkipped: false, toneCheckSkipped: true };
      serveStepsAndFocus();

      renderToday();

      expect(await screen.findByText(NOTE_LISTENING_TITLE)).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Focus" })).toBeInTheDocument();
      expect(screen.queryByText(NOTE_FOCUS_TITLE)).toBeNull();
      await user.click(screen.getByRole("button", { name: NOTE_LISTENING_LABEL }));
      expect(
        await screen.findByRole("heading", { name: "Listening practice page" }),
      ).toBeInTheDocument();
    });

    it("shows one note at a time: the focus note when both steps were skipped", async () => {
      storedFirstRun = { startSkipped: true, toneCheckSkipped: true };
      serveStepsAndFocus();

      renderToday();

      expect(await screen.findByText(NOTE_FOCUS_TITLE)).toBeInTheDocument();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
    });

    it("shows no note for an account with no recorded skip", async () => {
      serveStepsAndFocus();

      renderToday();

      expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
      expect(screen.queryByText(NOTE_FOCUS_TITLE)).toBeNull();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
      expect(screen.getByRole("group", { name: "Focus" })).toBeInTheDocument();
    });

    it("shows the plan with no note when the skipped steps cannot be read", async () => {
      serveStepsAndFocus();
      server.use(
        http.get(FIRST_RUN_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      );

      renderToday();

      expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
      expect(screen.queryByText(NOTE_FOCUS_TITLE)).toBeNull();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
    });

    it("draws no note on the offline view", async () => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      storedFirstRun = { startSkipped: false, toneCheckSkipped: true };
      serveStepsAndFocus();

      renderToday();

      expect(await screen.findByText(OFFLINE_TITLE)).toBeInTheDocument();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
    });

    it("keeps the listening note when a focus is saved from the toggle", async () => {
      const user = userEvent.setup();
      storedFirstRun = { startSkipped: false, toneCheckSkipped: true };
      serveStepsAndFocus();
      server.use(
        http.put(FOCUS_URL, async ({ request }) => {
          const body = (await request.json()) as { focus: string };
          // A focus save clears the start skip only; the listening skip stays.
          storedFirstRun = { startSkipped: false, toneCheckSkipped: true };
          return HttpResponse.json({ success: true, data: { focus: body.focus } });
        }),
      );

      renderToday();
      expect(await screen.findByText(NOTE_LISTENING_TITLE)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "HSK" }));

      expect(await screen.findByRole("heading", { name: "HSK shortcuts" })).toBeInTheDocument();
      expect(screen.getByText(NOTE_LISTENING_TITLE)).toBeInTheDocument();
    });

    it("does not show the listening note once finishing practice has cleared it", async () => {
      storedFirstRun = { startSkipped: false, toneCheckSkipped: true };
      serveStepsAndFocus();
      const first = renderToday();
      expect(await screen.findByText(NOTE_LISTENING_TITLE)).toBeInTheDocument();
      first.unmount();

      // Finish practice clears the tone skip on the server, then opens Today again.
      storedFirstRun = NO_SKIPS;
      renderToday();

      expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
      expect(screen.queryByText(NOTE_LISTENING_TITLE)).toBeNull();
    });
  });
});
