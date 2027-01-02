/**
 * SpeakingPage.test.tsx — Epic 56 / Story 56-4. The hub's signed-in, guest, loading, error and offline states, the
 * log sheet and the tutor sheet, with the API faked by MSW.
 */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import type { SpeakingLogRequest, SpeakingStatus } from "@mandarin/shared-types";
import type { AuthContextValue } from "features/auth";
import { server } from "src/mocks/server";
import { renderWithProviders } from "src/test-utils";
import { SpeakingPage } from "../SpeakingPage";

const BASE = "http://localhost:3001/api";
const STATUS_URL = `${BASE}${ROUTE_PATTERNS.speakingStatus}`;
const LOG_URL = `${BASE}${ROUTE_PATTERNS.speakingLog}`;

const status = (weekMinutes: number): SpeakingStatus => ({
  isoWeekKey: "2027-W01",
  weekMinutes,
  targetMinutes: 60,
  consecutiveZeroWeeks: 0,
  guardrailActive: false,
  belowPace: false,
  paceMinutes: 30,
  tutorLinks: [],
});

const USER: Partial<AuthContextValue> = {
  isAuthenticated: true,
  isLoading: false,
  user: { id: "user-a", email: "a@example.test" } as AuthContextValue["user"],
};
const GUEST: Partial<AuthContextValue> = { isAuthenticated: false, isLoading: false, user: null };

let weekMinutes = 20;
let statusReads = 0;
let logs: SpeakingLogRequest[] = [];
let logStatus = 201;

const handlers = () => [
  http.get(STATUS_URL, () => {
    statusReads += 1;
    return HttpResponse.json(status(weekMinutes));
  }),
  http.post(LOG_URL, async ({ request }) => {
    const body = (await request.json()) as SpeakingLogRequest;
    logs.push(body);
    if (logStatus >= 400) return HttpResponse.json({ code: "X" }, { status: logStatus });
    weekMinutes += body.durationMinutes;
    return HttpResponse.json({ id: "row", ...body, isoWeekKey: "2027-W01", replayed: false });
  }),
];

function renderPage(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/speak" element={<SpeakingPage />} />
      <Route path="/speak/prompt" element={<p>prompt screen</p>} />
    </Routes>,
    { route: "/speak", auth },
  );
}

const title = () => screen.getByRole("heading", { level: 1, name: "Speak" });
const button = (name: string) => screen.getByRole("button", { name });
const noButton = (name: string) => expect(screen.queryByRole("button", { name })).toBeNull();

async function openLogSheet() {
  fireEvent.click(await screen.findByRole("button", { name: "Log time" }));
  return screen.getByRole("dialog", { name: "Log speaking" });
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  weekMinutes = 20;
  statusReads = 0;
  logs = [];
  logStatus = 201;
  server.use(...handlers());
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("SpeakingPage — signed in", () => {
  it("shows the week, the first prompt and the tutor card", async () => {
    renderPage(USER);
    expect(await screen.findByText("This week: 20 of 60 minutes")).toBeInTheDocument();
    expect(screen.getByText("Meet the family · 5 minutes")).toBeInTheDocument();
    expect(screen.getByText("Talk with a tutor")).toBeInTheDocument();
    expect(title()).toBeInTheDocument();
  });

  it("opens the prompt screen from Start prompt", async () => {
    renderPage(USER);
    fireEvent.click(await screen.findByRole("link", { name: "Start prompt" }));
    expect(screen.getByText("prompt screen")).toBeInTheDocument();
  });

  it("logs an external session with 5 suggested and shows Saved instead of the tutor card", async () => {
    renderPage(USER);
    const sheet = await openLogSheet();
    expect(within(sheet).getByLabelText("Minutes")).toHaveValue(5);
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Saved 5 minutes")).toBeInTheDocument();
    expect(await screen.findByText("This week: 25 of 60 minutes")).toBeInTheDocument();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ sessionType: "external", durationMinutes: 5 });
    expect(screen.queryByRole("dialog")).toBeNull();
    noButton("Open tutor sites (leaves the app)");
  });

  it.each(["", "0", "241", "2.5"])("refuses %j minutes without a request", async (value) => {
    renderPage(USER);
    const sheet = await openLogSheet();
    fireEvent.change(within(sheet).getByLabelText("Minutes"), { target: { value } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(
      await within(sheet).findByText("Enter a whole number from 1 to 240 minutes."),
    ).toBeInTheDocument();
    expect(logs).toHaveLength(0);
  });

  it("keeps a failed save, says so, and disables Save", async () => {
    logStatus = 503;
    renderPage(USER);
    const sheet = await openLogSheet();
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(
      await within(sheet).findByText(
        "Could not save right now. Your minutes are kept and will be sent later.",
      ),
    ).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.queryByText("Saved 5 minutes")).toBeNull();
  });

  it("says a rejected save was not kept, and reuses the id within one opening", async () => {
    logStatus = 400;
    renderPage(USER);
    const sheet = await openLogSheet();
    const save = within(sheet).getByRole("button", { name: "Save" });
    fireEvent.click(save);
    expect(
      await within(sheet).findByText("Could not save these minutes. They were not kept."),
    ).toBeInTheDocument();
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(logs).toHaveLength(2));
    expect(logs[1].clientLogId).toBe(logs[0].clientLogId);

    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    const again = await openLogSheet();
    fireEvent.click(within(again).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(logs).toHaveLength(3));
    expect(logs[2].clientLogId).not.toBe(logs[0].clientLogId);
  });

  it("opens a sheet with both tutor sites, each in a new tab", async () => {
    renderPage(USER);
    fireEvent.click(await screen.findByRole("button", { name: /Open tutor sites/ }));
    const sheet = screen.getByRole("dialog", { name: "Talk with a tutor" });
    for (const name of ["iTalki", "Preply"]) {
      const link = within(sheet).getByRole("link", { name });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("keeps the title while loading", () => {
    server.use(http.get(STATUS_URL, () => new Promise<never>(() => {})));
    renderPage(USER);
    expect(title()).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Start prompt" })).toBeNull();
  });

  it("keeps the title while the sign-in state resolves", () => {
    renderPage({ ...USER, isLoading: true });
    expect(title()).toBeInTheDocument();
    expect(statusReads).toBe(0);
  });

  it("shows the load error with the prompt card, and Try again reloads", async () => {
    server.use(http.get(STATUS_URL, () => new HttpResponse(null, { status: 503 }), { once: true }));
    renderPage(USER);
    expect(await screen.findByText("Your speaking time could not be loaded.")).toBeInTheDocument();
    expect(title()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start prompt" })).toBeInTheDocument();
    noButton("Log time");
    fireEvent.click(button("Try again"));
    expect(await screen.findByText("This week: 20 of 60 minutes")).toBeInTheDocument();
  });

  it("shows the offline notice with the prompt card, and loads when back online", async () => {
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    server.use(http.get(STATUS_URL, () => HttpResponse.error(), { once: true }));
    renderPage(USER);
    expect(
      await screen.findByText(
        "You are offline. Your speaking time loads when you are back online.",
      ),
    ).toBeInTheDocument();
    expect(title()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start prompt" })).toBeInTheDocument();

    online.mockReturnValue(true);
    fireEvent(window, new Event("online"));
    expect(await screen.findByText("This week: 20 of 60 minutes")).toBeInTheDocument();
  });

  it("reads the week again once a queued log is replayed", async () => {
    localStorage.setItem(
      "speakingGuardrail.pendingLogs.user-a",
      JSON.stringify([
        {
          clientLogId: "queued-1",
          sessionType: "prompt",
          durationMinutes: 15,
          completedAt: new Date().toISOString(),
        },
      ]),
    );
    renderPage(USER);
    expect(await screen.findByText("This week: 35 of 60 minutes")).toBeInTheDocument();
    expect(logs).toHaveLength(1);
  });
});

describe("SpeakingPage — guest", () => {
  it("shows nothing logged, no Log time, no tutor card, and makes no request", () => {
    renderPage(GUEST);
    expect(screen.getByText("No speaking logged yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start prompt" })).toBeInTheDocument();
    noButton("Log time");
    noButton("Open tutor sites (leaves the app)");
    expect(statusReads).toBe(0);
    expect(logs).toHaveLength(0);
  });

  it("counts this week's device minutes against 60, not last week's", () => {
    const entry = (clientLogId: string, completedAt: string, durationMinutes: number) => ({
      clientLogId,
      sessionType: "prompt",
      durationMinutes,
      completedAt,
    });
    sessionStorage.setItem(
      "speakingGuardrail.guestLogs",
      JSON.stringify([
        entry("now", new Date().toISOString(), 10),
        entry("old", new Date(Date.now() - 8 * 86_400_000).toISOString(), 30),
      ]),
    );
    renderPage(GUEST);
    expect(screen.getByText("This week: 10 of 60 minutes")).toBeInTheDocument();
    noButton("Log time");
  });
});
