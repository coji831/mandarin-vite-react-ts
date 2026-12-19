/**
 * @file components/__tests__/GoalRouterWizard.integration.test.tsx
 * @description RTL integration tests for the goal-router wizard state matrix
 * (Epic 30 Stories 30-4, 30-5; Testing Trophy INTEGRATION tier): steps 1–4,
 * conditional syllabus, timeline helper, preview honesty and no-write paths,
 * registered commit (single POST / loading / error retry / changed:false),
 * guest session-local commit + GuestUpsell + sign-in handoff, prefill, a11y
 * hooks (live region, focus movement, landmarks/names), no router guard, and
 * the Story 31-9 router → tone-gate link when the server reports unpassed.
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import {
  COMMIT_ERROR_MESSAGE,
  GOAL_ROUTER_STORAGE_KEY,
  GUEST_SAVED_LABEL,
  GUEST_UPSELL_CTA,
  GUEST_UPSELL_DESCRIPTION,
  GUEST_UPSELL_TITLE,
  GoalRouterWizard,
  HANDOFF_CTA,
  readGuestGoalChoice,
  saveGuestGoalChoice,
  studyHoursHelperText,
} from "features/goal-router";
import { server } from "src/mocks/server";
import {
  PREVIEW_ERROR_DESCRIPTION,
  PREVIEW_ERROR_TITLE,
  PREVIEW_SECTION_LABEL,
  PREVIEW_SLOT_EMPTY_DESCRIPTIONS,
  PREVIEW_SLOT_EMPTY_TITLE,
} from "../../constants";
import { makeBothLoopsResponse, makePreviewResponse } from "../../__tests__/loopPreviewFixtures";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";
const DECISIONS_URL = "http://localhost:3001/api/v1/goal-router/decisions";
const PREVIEW_URL = "http://localhost:3001/api/v1/goal-router/preview";
const TONE_GATE_STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";

const USER: User = {
  id: "user-goal-router",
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

function phaseGate(overrides: Record<string, unknown> = {}) {
  return {
    id: "pg-user",
    currentPhase: 4,
    phase1Passed: true,
    phase2Passed: true,
    phase3Passed: true,
    phase4Unlocked: true,
    qualificationScore: 90,
    placedPhase: null,
    phase1Retention: 92,
    phase2Retention: 88,
    phase3Retention: 89,
    gateCriteria: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const OBJECTIVE = {
  certification: "Certification or academic — HSK exams, formal study",
  everyday: "Travel, family, or everyday speaking",
  notSure: "Not sure — start with Standard HSK, changeable later",
} as const;

const HORIZON = {
  within_3m: "Within 3 months",
  "3_to_6m": "3–6 months",
  "6_to_12m": "6–12 months",
  open: "No fixed timeline",
} as const;

const HANDWRITING = {
  avoid: "Prefer to avoid handwriting for now",
  some: "Willing to handwrite the HSK subset",
  want: "Want handwriting / writing practice",
} as const;

let lastLocation: { pathname: string; state: unknown } | null = null;

function LocationProbe() {
  const location = useLocation();
  lastLocation = { pathname: location.pathname, state: location.state };
  return null;
}

function renderWizard({ authenticated = false }: { authenticated?: boolean } = {}) {
  lastLocation = null;
  return render(
    <AuthContext.Provider value={authenticated ? USER_AUTH : GUEST_AUTH}>
      <MemoryRouter initialEntries={["/learn/goal-router"]}>
        <LocationProbe />
        <GoalRouterWizard />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

type TestUser = ReturnType<typeof userEvent.setup>;

async function chooseOption(user: TestUser, name: string) {
  await user.click(screen.getByRole("radio", { name }));
}

async function clickContinue(user: TestUser) {
  await user.click(screen.getByRole("button", { name: "Continue" }));
}

async function advanceToPreview(
  user: TestUser,
  answers: { objective: string; horizon: string; handwriting: string },
  { settlePreview = true }: { settlePreview?: boolean } = {},
) {
  await chooseOption(user, answers.objective);
  await clickContinue(user);
  await chooseOption(user, answers.horizon);
  await clickContinue(user);
  await chooseOption(user, answers.handwriting);
  await clickContinue(user);
  await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
  if (settlePreview) {
    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });
  }
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  server.use(
    http.get(PHASE_GATE_URL, () => HttpResponse.json(phaseGate())),
    // Default preview: the real 35 backend returns standardHsk + fastCasual null.
    http.get(PREVIEW_URL, () => HttpResponse.json(makePreviewResponse())),
    // Default: server reports the gate passed, so no link renders unless a
    // test overrides it with an unpassed status.
    http.get(TONE_GATE_STATUS_URL, () => HttpResponse.json({ passed: true })),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("GoalRouterWizard — steps 1–3", () => {
  it("renders step 1 with progress, live region, disabled Continue, and no Back", () => {
    renderWizard();

    expect(screen.getByRole("heading", { level: 1, name: "Your main goal" })).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(
      screen.getByText("Choose what you're working toward — changeable later."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Step 1 of 4: Your main goal");

    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "25");
    expect(progress).toHaveAttribute("aria-valuetext", "Goal router progress");

    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();

    expect(screen.getByRole("radiogroup", { name: "What is your main goal?" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: OBJECTIVE.notSure })).toBeInTheDocument();
    // No syllabus line until certification is selected.
    expect(screen.queryByText(/Syllabus:/)).not.toBeInTheDocument();
  });

  it("shows the syllabus line only for certification and never offers HSK 2.0", async () => {
    const user = userEvent.setup();
    renderWizard();

    await chooseOption(user, OBJECTIVE.certification);
    expect(screen.getByText("Syllabus: HSK 3.0 (2025)")).toBeInTheDocument();
    expect(screen.queryByText(/HSK 2\.0/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();

    await chooseOption(user, OBJECTIVE.everyday);
    expect(screen.queryByText(/Syllabus:/)).not.toBeInTheDocument();

    await chooseOption(user, OBJECTIVE.notSure);
    expect(screen.queryByText(/Syllabus:/)).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: OBJECTIVE.notSure })).toBeChecked();
  });

  it("advances through timeline and handwriting with helper text, Back, live region and focus", async () => {
    const user = userEvent.setup();
    renderWizard();

    await chooseOption(user, OBJECTIVE.everyday);
    await clickContinue(user);

    expect(screen.getByRole("heading", { level: 1, name: "Your timeline" })).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByRole("status")).toHaveTextContent("Step 2 of 4: Your timeline");
    await waitFor(() =>
      expect(document.activeElement).toHaveTextContent("Step 2 of 4: Your timeline"),
    );
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    const radiogroup = screen.getByRole("radiogroup", {
      name: "When do you want to reach your goal?",
    });

    await chooseOption(user, HORIZON.within_3m);
    expect(screen.getByText("About 7 hours of study a week.")).toBeInTheDocument();
    expect(radiogroup).toHaveAttribute("aria-describedby", "goal-router-horizon-helper");

    await chooseOption(user, HORIZON["3_to_6m"]);
    expect(screen.getByText(studyHoursHelperText("3_to_6m"))).toBeInTheDocument();

    await chooseOption(user, HORIZON["6_to_12m"]);
    expect(screen.getByText(studyHoursHelperText("6_to_12m"))).toBeInTheDocument();

    await chooseOption(user, HORIZON.open);
    expect(screen.getByText(studyHoursHelperText("open"))).toBeInTheDocument();

    await clickContinue(user);
    expect(screen.getByRole("heading", { level: 1, name: "Handwriting" })).toBeInTheDocument();
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "75");
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 1, name: "Your timeline" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: HORIZON.open })).toBeChecked();
  });
});

describe("GoalRouterWizard — step 4 summary and honest preview", () => {
  it("renders the computed summary + real standard preview + fast_casual Empty with no write on preview/back paths", async () => {
    const user = userEvent.setup();
    let posts = 0;
    let previewReads = 0;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const removeItem = vi.spyOn(Storage.prototype, "removeItem");
    server.use(
      http.get(PREVIEW_URL, () => {
        previewReads += 1;
        return HttpResponse.json(makePreviewResponse());
      }),
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    renderWizard();

    await advanceToPreview(user, {
      objective: OBJECTIVE.certification,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.some,
    });

    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    // Summary badge + preview card track Badge.
    expect(screen.getAllByText("Standard HSK")).toHaveLength(2);
    expect(screen.getByText("Weekly study target: 7 hours.")).toBeInTheDocument();
    expect(screen.getByText("Syllabus: HSK 3.0 (2025).")).toBeInTheDocument();
    expect(screen.getByText("Changeable later — re-run this router any time.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Standard HSK Loop" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Listening & speaking 40–50%")).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Standard HSK Loop sample items" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(5);
    expect(screen.getByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeInTheDocument();
    expect(screen.getByText(PREVIEW_SLOT_EMPTY_DESCRIPTIONS.fast_casual)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Standard HSK" })).toBeInTheDocument();
    expect(screen.queryByText("Current track: Standard HSK.")).not.toBeInTheDocument();

    // Preview is read-only: no decision POST, no goal-router storage write
    // (the pre-existing phase-gate cache may write its own key).
    expect(previewReads).toBe(1);
    expect(posts).toBe(0);
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    const goalRouterWrites = [...setItem.mock.calls, ...removeItem.mock.calls].filter(
      ([key]) => key === GOAL_ROUTER_STORAGE_KEY,
    );
    expect(goalRouterWrites).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { level: 1, name: "Handwriting" })).toBeInTheDocument();
    await clickContinue(user);
    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });

    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(posts).toBe(0);
    expect(
      [...setItem.mock.calls, ...removeItem.mock.calls].filter(
        ([key]) => key === GOAL_ROUTER_STORAGE_KEY,
      ),
    ).toHaveLength(0);
    setItem.mockRestore();
    removeItem.mockRestore();
  });

  it("renders both loop cards when the preview endpoint returns both real providers (Story 38-5 mirror of the backend adapters)", async () => {
    const user = userEvent.setup();
    let posts = 0;
    server.use(
      http.get(PREVIEW_URL, () => HttpResponse.json(makeBothLoopsResponse())),
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    renderWizard();

    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.avoid,
    });

    expect(
      await screen.findByRole("heading", { level: 3, name: "Fast Casual Loop" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Standard HSK Loop" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(PREVIEW_SLOT_EMPTY_TITLE)).toBeNull();
    expect(
      within(screen.getByRole("list", { name: "Fast Casual Loop sample items" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(4);
    expect(screen.getByText("Listening & speaking 75–85%")).toBeInTheDocument();
    expect(screen.getByText("Reading & recognition 15–25%")).toBeInTheDocument();
    expect(screen.getAllByText("Fast Casual")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Start Fast Casual" })).toBeInTheDocument();
    expect(posts).toBe(0);
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
  });

  it("shows loading Skeleton cards with aria-busy while the preview is in flight", async () => {
    const user = userEvent.setup();
    server.use(http.get(PREVIEW_URL, () => new Promise(() => {})));
    renderWizard();

    await advanceToPreview(
      user,
      {
        objective: OBJECTIVE.everyday,
        horizon: HORIZON.within_3m,
        handwriting: HANDWRITING.avoid,
      },
      { settlePreview: false },
    );

    const region = screen.getByRole("region", { name: PREVIEW_SECTION_LABEL });
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(region.querySelectorAll(".sp-skeleton")).toHaveLength(2);
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    // The unchanged commit area is still rendered outside the preview step.
    expect(screen.getByRole("button", { name: "Start Fast Casual" })).toBeInTheDocument();
  });

  it("shows the preview error Alert and retries with the ghost Try again button", async () => {
    const user = userEvent.setup();
    let previewCalls = 0;
    let posts = 0;
    server.use(
      http.get(PREVIEW_URL, () => {
        previewCalls += 1;
        if (previewCalls === 1) {
          return HttpResponse.json(
            { code: "LOAD_FAILED", message: "Failed to load loop preview", requestId: "req-1" },
            { status: 500 },
          );
        }
        return HttpResponse.json(makePreviewResponse());
      }),
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    renderWizard();

    await advanceToPreview(
      user,
      {
        objective: OBJECTIVE.everyday,
        horizon: HORIZON.within_3m,
        handwriting: HANDWRITING.avoid,
      },
      { settlePreview: false },
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(PREVIEW_ERROR_TITLE);
    expect(alert).toHaveTextContent(PREVIEW_ERROR_DESCRIPTION);
    const retry = screen.getByRole("button", { name: "Try again" });
    expect(retry.className).toContain("sp-btn-ghost");

    await user.click(retry);

    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(previewCalls).toBe(2);
    expect(posts).toBe(0);
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
  });

  it("recomputes the summary and CTA from the answers (Fast Casual path)", async () => {
    const user = userEvent.setup();
    renderWizard();

    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.avoid,
    });

    expect(screen.getByText("Fast Casual")).toBeInTheDocument();
    expect(screen.getByText("Weekly study target: 7 hours.")).toBeInTheDocument();
    expect(screen.queryByText(/Syllabus:/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Fast Casual" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    await chooseOption(user, HORIZON.open);
    await clickContinue(user);
    await clickContinue(user);
    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });

    expect(screen.getByText("Fast Casual")).toBeInTheDocument();
    expect(screen.getByText("Weekly study target: 2 hours.")).toBeInTheDocument();
  });

  it("renders the not_sure changeable-later copy on step 4", async () => {
    const user = userEvent.setup();
    renderWizard();

    await advanceToPreview(user, {
      objective: OBJECTIVE.notSure,
      horizon: HORIZON.open,
      handwriting: HANDWRITING.avoid,
    });

    expect(screen.getAllByText("Standard HSK")).toHaveLength(2);
    expect(
      screen.getByText("You chose not sure, so we started you on Standard HSK — changeable later."),
    ).toBeInTheDocument();
    expect(screen.getByText("Weekly study target: 2 hours.")).toBeInTheDocument();
    expect(screen.queryByText(/Syllabus:/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Standard HSK" })).toBeInTheDocument();
  });
});

describe("GoalRouterWizard — registered commit", () => {
  it("commits once, shows the server confirmation, and moves focus to it", async () => {
    const user = userEvent.setup();
    let calls = 0;
    let postedBody: unknown;
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });

    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        calls += 1;
        postedBody = await request.json();
        await held;
        return HttpResponse.json({
          track: "fast_casual",
          previousTrack: null,
          changed: true,
          weeklyStudyHours: 7,
          syllabusPreference: null,
          goalObjective: "everyday",
          historyEntryCreated: true,
        });
      }),
    );

    renderWizard({ authenticated: true });
    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.avoid,
    });

    const cta = screen.getByRole("button", { name: "Start Fast Casual" });
    fireEvent.click(cta);
    fireEvent.click(cta);

    await waitFor(() => expect(calls).toBe(1));
    expect(screen.getByRole("button", { name: "Start Fast Casual" })).toBeDisabled();

    await act(async () => {
      release();
    });

    const backLink = await screen.findByRole("link", { name: "Back to dashboard" });
    const confirmation = backLink.closest("[tabindex='-1']") as HTMLElement;

    expect(calls).toBe(1);
    expect(postedBody).toEqual({
      objective: "everyday",
      horizon: "within_3m",
      handwriting: "avoid",
    });
    expect(postedBody).not.toHaveProperty("syllabusPreference");
    expect(screen.queryByRole("button", { name: "Start Fast Casual" })).not.toBeInTheDocument();
    expect(confirmation).not.toBeNull();
    expect(within(confirmation).getByText("Fast Casual")).toBeInTheDocument();
    expect(within(confirmation).getByText("Weekly study target: 7 hours.")).toBeInTheDocument();
    expect(backLink).toHaveAttribute("href", "/");
    expect(document.activeElement).toBe(confirmation);
  });

  it.each([
    { status: 400, code: "VALIDATION_ERROR", message: "Failed to validate goal answers" },
    { status: 500, code: "UPDATE_FAILED", message: "Failed to update learner track" },
  ])(
    "shows inline error copy and retries after a $status failure",
    async ({ status, code, message }) => {
      const user = userEvent.setup();
      let calls = 0;
      server.use(
        http.post(DECISIONS_URL, () => {
          calls += 1;
          if (calls === 1) {
            return HttpResponse.json({ code, message, requestId: "req-1" }, { status });
          }
          return HttpResponse.json({
            track: "fast_casual",
            previousTrack: null,
            changed: true,
            weeklyStudyHours: 7,
            syllabusPreference: null,
            goalObjective: "everyday",
            historyEntryCreated: true,
          });
        }),
      );

      renderWizard({ authenticated: true });
      await advanceToPreview(user, {
        objective: OBJECTIVE.everyday,
        horizon: HORIZON.within_3m,
        handwriting: HANDWRITING.avoid,
      });

      await user.click(screen.getByRole("button", { name: "Start Fast Casual" }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(COMMIT_ERROR_MESSAGE);
      expect(screen.queryByText(code)).not.toBeInTheDocument();
      expect(screen.queryByText(message)).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: "Preview both loops, then choose" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Try again" }));
      await screen.findByRole("link", { name: "Back to dashboard" });
      expect(calls).toBe(2);
    },
  );

  it("prefills from the phase gate, shows the current track, and handles changed:false", async () => {
    const user = userEvent.setup();
    let postedBody: Record<string, unknown> | undefined;
    let calls = 0;

    server.use(
      http.get(PHASE_GATE_URL, () =>
        HttpResponse.json(
          phaseGate({
            track: "standard_hsk",
            weeklyStudyHours: 7,
            syllabusPreference: "2025",
            goalObjective: "certification",
            goalHorizon: "within_3m",
            handwritingTolerance: "some",
          }),
        ),
      ),
      http.post(DECISIONS_URL, async ({ request }) => {
        calls += 1;
        postedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          track: "standard_hsk",
          previousTrack: "standard_hsk",
          changed: false,
          weeklyStudyHours: 7,
          syllabusPreference: "2025",
          goalObjective: "certification",
          historyEntryCreated: false,
        });
      }),
    );

    renderWizard({ authenticated: true });

    await waitFor(() =>
      expect(screen.getByRole("radio", { name: OBJECTIVE.certification })).toBeChecked(),
    );
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();

    await clickContinue(user);
    expect(screen.getByRole("radio", { name: HORIZON.within_3m })).toBeChecked();
    await clickContinue(user);
    expect(screen.getByRole("radio", { name: HANDWRITING.some })).toBeChecked();
    await clickContinue(user);

    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    expect(screen.getByText("Current track: Standard HSK.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start Standard HSK" }));
    const backLink = await screen.findByRole("link", { name: "Back to dashboard" });
    const confirmation = backLink.closest("[tabindex='-1']") as HTMLElement;

    expect(calls).toBe(1);
    expect(postedBody).toMatchObject({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
      syllabusPreference: "2025",
    });
    expect(
      within(confirmation).getByText("No change — you're still on Standard HSK."),
    ).toBeInTheDocument();
    expect(within(confirmation).getByText("Syllabus: HSK 3.0 (2025).")).toBeInTheDocument();
  });
});

describe("GoalRouterWizard — guest semantics and sign-in handoff", () => {
  it("commits a guest choice locally only, shows the saved label + GuestUpsell, and links sign-in from the router", async () => {
    const user = userEvent.setup();
    let posts = 0;
    server.use(
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    renderWizard();
    await advanceToPreview(user, {
      objective: OBJECTIVE.certification,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.some,
    });

    await user.click(screen.getByRole("button", { name: "Start Standard HSK" }));

    expect(posts).toBe(0);
    expect(screen.queryByRole("button", { name: "Start Standard HSK" })).not.toBeInTheDocument();

    const savedLabel = screen.getByText(GUEST_SAVED_LABEL);
    expect(savedLabel).toHaveAttribute("role", "status");
    expect(screen.getByRole("heading", { level: 2, name: GUEST_UPSELL_TITLE })).toBeInTheDocument();
    expect(screen.getByText(GUEST_UPSELL_DESCRIPTION)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: GUEST_UPSELL_CTA })).toBeInTheDocument();

    const stored = readGuestGoalChoice();
    expect(stored).toMatchObject({
      track: "standard_hsk",
      weeklyStudyHours: 7,
      syllabusPreference: "2025",
      goalObjective: "certification",
    });
    expect(JSON.parse(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)!).answers).toEqual({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
      syllabusPreference: "2025",
    });

    const signIn = screen.getByRole("link", { name: "Sign in" });
    expect(signIn).toHaveAttribute("href", "/auth/login");
    await user.click(signIn);
    await waitFor(() => expect(lastLocation?.pathname).toBe("/auth/login"));
    expect(lastLocation?.state).toEqual({ from: "/learn/goal-router" });
  });

  it("guest upsell CTA navigates to register with the goal-router return path", async () => {
    const user = userEvent.setup();
    renderWizard();
    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON["3_to_6m"],
      handwriting: HANDWRITING.avoid,
    });

    await user.click(screen.getByRole("button", { name: "Start Fast Casual" }));
    await user.click(screen.getByRole("button", { name: GUEST_UPSELL_CTA }));

    await waitFor(() => expect(lastLocation?.pathname).toBe("/auth/register"));
    expect(lastLocation?.state).toEqual({ from: "/learn/goal-router" });
  });

  it("keeps the guest choice across a session boundary and shows it saved on return", async () => {
    const user = userEvent.setup();
    const first = renderWizard();

    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON["3_to_6m"],
      handwriting: HANDWRITING.avoid,
    });
    await user.click(screen.getByRole("button", { name: "Start Fast Casual" }));
    expect(readGuestGoalChoice()?.track).toBe("fast_casual");

    first.unmount();

    let posts = 0;
    server.use(
      http.post(DECISIONS_URL, () => {
        posts += 1;
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    renderWizard();
    expect(await screen.findByRole("radio", { name: OBJECTIVE.everyday })).toBeChecked();

    await clickContinue(user);
    expect(screen.getByRole("radio", { name: HORIZON["3_to_6m"] })).toBeChecked();
    await clickContinue(user);
    expect(screen.getByRole("radio", { name: HANDWRITING.avoid })).toBeChecked();
    await clickContinue(user);

    expect(await screen.findByText(GUEST_SAVED_LABEL)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: GUEST_UPSELL_TITLE })).toBeInTheDocument();
    expect(posts).toBe(0);
  });

  it("shows the inline error and retries when a guest local write fails", async () => {
    const user = userEvent.setup();
    renderWizard();
    await advanceToPreview(user, {
      objective: OBJECTIVE.everyday,
      horizon: HORIZON.within_3m,
      handwriting: HANDWRITING.avoid,
    });

    const original = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === GOAL_ROUTER_STORAGE_KEY) throw new Error("QuotaExceededError");
      return original.call(this, key, value);
    });

    await user.click(screen.getByRole("button", { name: "Start Fast Casual" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(COMMIT_ERROR_MESSAGE);
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(screen.queryByText(GUEST_SAVED_LABEL)).not.toBeInTheDocument();

    spy.mockRestore();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(GUEST_SAVED_LABEL)).toBeInTheDocument();
    expect(readGuestGoalChoice()?.track).toBe("fast_casual");
  });

  it("surfaces the handoff immediately when an authenticated visitor returns with a local choice", async () => {
    saveGuestGoalChoice({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });

    renderWizard({ authenticated: true });

    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(
      screen.getByText("You chose Fast Casual on this device. Save it to your account?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: HANDOFF_CTA })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  });

  it("treats an edited draft as a normal registered commit and clears the local key on success", async () => {
    const user = userEvent.setup();
    saveGuestGoalChoice({
      objective: "everyday",
      horizon: "within_3m",
      handwriting: "avoid",
    });

    let calls = 0;
    let postedBody: Record<string, unknown> | undefined;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        calls += 1;
        postedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          track: "standard_hsk",
          previousTrack: null,
          changed: true,
          weeklyStudyHours: 7,
          syllabusPreference: "2025",
          goalObjective: "certification",
          historyEntryCreated: true,
        });
      }),
    );

    renderWizard({ authenticated: true });
    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    expect(screen.getByRole("button", { name: HANDOFF_CTA })).toBeInTheDocument();

    // Go back to step 1 and change the objective: the draft no longer matches
    // the device-local choice, so the handoff must not be offered.
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    await chooseOption(user, OBJECTIVE.certification);
    await clickContinue(user);
    await clickContinue(user);
    await clickContinue(user);

    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    await screen.findByRole("heading", { level: 3, name: "Standard HSK Loop" });
    expect(screen.getAllByText("Standard HSK")).toHaveLength(2);
    expect(screen.getByText("Weekly study target: 7 hours.")).toBeInTheDocument();
    expect(screen.getByText("Syllabus: HSK 3.0 (2025).")).toBeInTheDocument();
    expect(
      screen.queryByText("You chose Fast Casual on this device. Save it to your account?"),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: HANDOFF_CTA })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start Standard HSK" }));

    await screen.findByRole("link", { name: "Back to dashboard" });
    expect(calls).toBe(1);
    expect(postedBody).toEqual({
      objective: "certification",
      horizon: "within_3m",
      handwriting: "avoid",
      syllabusPreference: "2025",
    });
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
  });

  it("offers the authenticated handoff, keeps the local choice on failure, and clears it after retry succeeds", async () => {
    const user = userEvent.setup();
    saveGuestGoalChoice({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });

    let calls = 0;
    let postedBody: unknown;
    server.use(
      http.post(DECISIONS_URL, async ({ request }) => {
        calls += 1;
        postedBody = await request.json();
        if (calls === 1) {
          return HttpResponse.json(
            {
              code: "UPDATE_FAILED",
              message: "Failed to update learner track",
              requestId: "req-1",
            },
            { status: 500 },
          );
        }
        return HttpResponse.json({
          track: "fast_casual",
          previousTrack: null,
          changed: true,
          weeklyStudyHours: 5,
          syllabusPreference: null,
          goalObjective: "everyday",
          historyEntryCreated: true,
        });
      }),
    );

    renderWizard({ authenticated: true });

    await screen.findByRole("heading", { level: 1, name: "Preview both loops, then choose" });
    expect(
      screen.getByText("You chose Fast Casual on this device. Save it to your account?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: HANDOFF_CTA })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start Fast Casual" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: HANDOFF_CTA }));

    expect(await screen.findByRole("alert")).toHaveTextContent(COMMIT_ERROR_MESSAGE);
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).not.toBeNull();
    expect(
      screen.getByText("You chose Fast Casual on this device. Save it to your account?"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: HANDOFF_CTA })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    const backLink = await screen.findByRole("link", { name: "Back to dashboard" });
    const confirmation = backLink.closest("[tabindex='-1']") as HTMLElement;
    expect(calls).toBe(2);
    expect(postedBody).toEqual({
      objective: "everyday",
      horizon: "3_to_6m",
      handwriting: "avoid",
    });
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(within(confirmation).getByText("Weekly study target: 5 hours.")).toBeInTheDocument();
    expect(document.activeElement).toBe(confirmation);
  });
});

describe("GoalRouterWizard — no router guard", () => {
  it("renders for a guest even when toneGatePassed and shows no tone-gate link when passed", async () => {
    let statusRead = false;
    server.use(
      http.get(PHASE_GATE_URL, () =>
        HttpResponse.json(phaseGate({ toneGatePassed: true, track: null })),
      ),
      http.get(TONE_GATE_STATUS_URL, () => {
        statusRead = true;
        return HttpResponse.json({ passed: true });
      }),
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Your main goal" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(statusRead).toBe(true));
    expect(lastLocation?.pathname).toBe("/learn/goal-router");
    expect(screen.queryByRole("link", { name: /tone gate/i })).not.toBeInTheDocument();
  });
});

describe("GoalRouterWizard — tone-gate link (Story 31-9)", () => {
  it("links a guest to /learn/tone-gate when the server reports the gate unpassed", async () => {
    const user = userEvent.setup();
    server.use(http.get(TONE_GATE_STATUS_URL, () => HttpResponse.json({ passed: false })));

    renderWizard();

    const link = await screen.findByRole("link", { name: "Take the tone gate" });
    expect(link).toHaveAttribute("href", "/learn/tone-gate");
    expect(screen.getByRole("heading", { level: 1, name: "Your main goal" })).toBeInTheDocument();
    expect(lastLocation?.pathname).toBe("/learn/goal-router");

    await user.click(link);
    expect(lastLocation?.pathname).toBe("/learn/tone-gate");
  });

  it("links a registered learner to /learn/tone-gate when the server reports the gate unpassed", async () => {
    server.use(http.get(TONE_GATE_STATUS_URL, () => HttpResponse.json({ passed: false })));

    renderWizard({ authenticated: true });

    const link = await screen.findByRole("link", { name: "Take the tone gate" });
    expect(link).toHaveAttribute("href", "/learn/tone-gate");
    expect(screen.getByRole("heading", { level: 1, name: "Your main goal" })).toBeInTheDocument();
    expect(lastLocation?.pathname).toBe("/learn/goal-router");
  });

  it("shows no tone-gate link for a registered learner when the server reports the gate passed", async () => {
    let statusRead = false;
    server.use(
      http.get(TONE_GATE_STATUS_URL, () => {
        statusRead = true;
        return HttpResponse.json({ passed: true });
      }),
    );

    renderWizard({ authenticated: true });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Your main goal" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(statusRead).toBe(true));
    expect(screen.queryByRole("link", { name: /tone gate/i })).not.toBeInTheDocument();
  });

  it("shows no link and keeps the wizard flow usable when the status read fails", async () => {
    const user = userEvent.setup();
    let statusRead = false;
    server.use(
      http.get(TONE_GATE_STATUS_URL, () => {
        statusRead = true;
        return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
      }),
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Your main goal" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(statusRead).toBe(true));
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: /tone gate/i })).not.toBeInTheDocument(),
    );

    await chooseOption(user, OBJECTIVE.everyday);
    await clickContinue(user);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Your timeline" }),
    ).toBeInTheDocument();
  });
});
