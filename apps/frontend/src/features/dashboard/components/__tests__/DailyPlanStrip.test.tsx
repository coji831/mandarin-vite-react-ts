/**
 * @file components/__tests__/DailyPlanStrip.test.tsx
 * @description RTL integration tests for the dashboard daily-plan strip
 * container (Epic 35 / Story 35-8): loading, populated, no-track empty, gated
 * (403 mapping), error + retry, degraded edge, hidden for `fast_casual` and
 * hidden for guests — with MSW-mocked HTTP and real routing.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { server } from "src/mocks/server";
import { DailyPlanStrip } from "../DailyPlanStrip";
import {
  makeDegradedPlan,
  makeFastCasualPlan,
  makeNoTrackPlan,
  makePhaseGate,
  makeStandardPlan,
} from "../../__tests__/dailyPlanFixtures";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";
const STUDY_QUEUE_URL = "http://localhost:3001/api/v1/study/queue";

const USER: User = {
  id: "user-daily-plan",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

const USER_AUTH: AuthContextValue = {
  ...GUEST_AUTH,
  user: USER,
  isAuthenticated: true,
};

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname}</p>;
}

function renderStrip(auth: AuthContextValue = USER_AUTH) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={["/"]}>
        <DailyPlanStrip />
        <LocationProbe />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  server.use(
    http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate())),
    http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeStandardPlan())),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("DailyPlanStrip", () => {
  it("renders the populated state: section, h2, badge, item/band chips as text, secondary Start", async () => {
    const user = userEvent.setup();
    renderStrip();

    await waitFor(() => expect(screen.getByText("20 items")).toBeInTheDocument());

    const region = screen.getByRole("region", { name: "Today's standard plan" });
    expect(region.tagName).toBe("SECTION");
    expect(
      screen.getByRole("heading", { level: 2, name: "Today's standard plan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Standard HSK")).toBeInTheDocument();
    expect(screen.getByText("Listening & speaking 45%")).toBeInTheDocument();
    expect(screen.getByText("Reading & recognition 45%")).toBeInTheDocument();
    expect(screen.getByText("Writing 10% · official subset")).toBeInTheDocument();

    // One-primary-CTA law: every strip action is secondary/ghost.
    expect(region.querySelectorAll(".sp-btn-primary")).toHaveLength(0);
    const start = screen.getByRole("button", { name: "Start today's session" });
    expect(start.className).toContain("sp-btn-secondary");

    // No fabricated progress: StudyQueueResponse has no completion state.
    expect(screen.queryByRole("progressbar")).toBeNull();

    // No composed session route exists: Start opens the existing review entry.
    await user.click(start);
    expect(screen.getByTestId("location")).toHaveTextContent("/practices/review");
  });

  it("renders the loading state with aria-busy and a disabled Start", () => {
    server.use(http.get(STUDY_QUEUE_URL, () => new Promise(() => {})));

    renderStrip();

    const region = screen.getByRole("region", { name: "Today's standard plan" });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start today's session" })).toBeDisabled();
    expect(screen.queryByText(/items$/)).toBeNull();
  });

  it("renders the no-track empty state and routes to the goal router", async () => {
    const user = userEvent.setup();
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeNoTrackPlan())));

    renderStrip();

    await waitFor(() => expect(screen.getByText("Choose your study track")).toBeInTheDocument());
    expect(screen.queryByText(/Listening & speaking/)).toBeNull();
    const cta = screen.getByRole("button", { name: "Open the goal router" });
    expect(cta.className).toContain("sp-btn-secondary");

    await user.click(cta);
    expect(screen.getByTestId("location")).toHaveTextContent("/learn/goal-router");
  });

  it("renders the gated state on 403 TONE_GATE_REQUIRED and routes to the tone gate", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          {
            code: "TONE_GATE_REQUIRED",
            message: "Failed to access gated study queue",
            requestId: "req-gated",
          },
          { status: 403 },
        ),
      ),
    );

    renderStrip();

    await waitFor(() =>
      expect(screen.getByText("Pass the tone check to open your study queue")).toBeInTheDocument(),
    );
    const cta = screen.getByRole("button", { name: "Take the tone gate" });
    expect(cta.className).toContain("sp-btn-ghost");
    expect(screen.queryByRole("alert")).toBeNull();

    await user.click(cta);
    expect(screen.getByTestId("location")).toHaveTextContent("/learn/tone-gate");
  });

  it("renders the error state with an Alert and retries into the populated state", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(STUDY_QUEUE_URL, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { code: "LOAD_FAILED", message: "Failed to load study queue", requestId: "req-1" },
            { status: 500 },
          );
        }
        return HttpResponse.json(makeStandardPlan());
      }),
    );

    renderStrip();

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Could not load today's plan");
    expect(alert).toHaveTextContent("Failed to load study queue");
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry.className).toContain("sp-btn-ghost");

    await user.click(retry);

    await waitFor(() => expect(screen.getByText("20 items")).toBeInTheDocument());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(calls).toBe(2);
  });

  it("shows the degraded edge as a text note with the server band values, not an error", async () => {
    server.use(http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeDegradedPlan())));

    renderStrip();

    await waitFor(() => expect(screen.getByText("20 items")).toBeInTheDocument());

    expect(screen.getByText("Listening & speaking 50%")).toBeInTheDocument();
    expect(screen.getByText("Reading & recognition 50%")).toBeInTheDocument();
    expect(screen.getByText("Writing 0% · official subset")).toBeInTheDocument();
    expect(screen.getByText(/Some bands are short today/)).toHaveTextContent(
      "Server bands: Listening & speaking 50%, Reading & recognition 50%, Writing 0%.",
    );
    // The anchor targets (45 / 42.5 / 12.5) are never fabricated.
    expect(screen.queryByText(/42\.5%|12\.5%|45%/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the fast_casual audio-first mix from the server bands only", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeFastCasualPlan())),
    );

    renderStrip();

    await waitFor(() => expect(screen.getByText("20 items")).toBeInTheDocument());
    expect(
      screen.getByRole("heading", { level: 2, name: "Today's audio-first plan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Fast casual")).toBeInTheDocument();
    expect(screen.getByText("Listening & speaking 80%")).toBeInTheDocument();
    expect(screen.getByText("Reading & recognition 20%")).toBeInTheDocument();
    // The server omitted the writing band: no fabricated 0% chip.
    expect(screen.queryByText(/Writing/)).toBeNull();
    expect(screen.queryByText(/45%|10%/)).toBeNull();
    expect(screen.getByRole("button", { name: "Start today's session" }).className).toContain(
      "sp-btn-secondary",
    );
  });

  it("shows a 0% writing chip for fast_casual only when the server returns that band", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(makeFastCasualPlan({ withZeroWriting: true })),
      ),
    );

    renderStrip();

    await waitFor(() => expect(screen.getByText("Listening & speaking 80%")).toBeInTheDocument());
    expect(screen.getByText(/^Writing 0%/)).toBeInTheDocument();
  });

  it("renders the fast_casual loading state with the audio-first heading", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () => new Promise(() => {})),
    );

    renderStrip();

    const region = await screen.findByRole("region", { name: "Today's audio-first plan" });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Start today's session" })).toBeDisabled();
  });

  it("renders the fast_casual no-track and error states", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () => HttpResponse.json(makeNoTrackPlan())),
    );
    const first = renderStrip();
    await waitFor(() => expect(screen.getByText("Choose your study track")).toBeInTheDocument());
    first.unmount();

    server.use(
      http.get(STUDY_QUEUE_URL, () =>
        HttpResponse.json(
          { code: "LOAD_FAILED", message: "Failed to load study queue", requestId: "r" },
          { status: 500 },
        ),
      ),
    );
    renderStrip();
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows the degraded note for a fast_casual shortfall using server values", async () => {
    const plan = { ...makeFastCasualPlan(), degraded: true };
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json(makePhaseGate({ track: "fast_casual" }))),
      http.get(STUDY_QUEUE_URL, () => HttpResponse.json(plan)),
    );

    renderStrip();

    await waitFor(() => expect(screen.getByText(/Some bands are short today/)).toBeInTheDocument());
    expect(screen.getByText(/Some bands are short today/)).toHaveTextContent(
      "Server bands: Listening & speaking 80%, Reading & recognition 20%.",
    );
  });

  it("is hidden for guests without requesting the queue", async () => {
    let queueCalls = 0;
    server.use(
      http.get(PHASE_GATE_URL, () =>
        HttpResponse.json(makePhaseGate({ isGuest: true, currentPhase: 1, track: null })),
      ),
      http.get(STUDY_QUEUE_URL, () => {
        queueCalls += 1;
        return HttpResponse.json(makeStandardPlan());
      }),
    );

    renderStrip(GUEST_AUTH);

    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Today's standard plan" })).toBeNull(),
    );
    expect(screen.queryByRole("heading", { name: "Today's standard plan" })).toBeNull();
    expect(queueCalls).toBe(0);
  });
});
