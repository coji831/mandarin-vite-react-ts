/**
 * @file components/__tests__/ToneGateWizard.integration.test.tsx
 * @description RTL integration tests for the tone-gate wizard surface (Epic 31
 * Story 31-8; Testing Trophy INTEGRATION tier): the 12 surface states
 * (`default`, `hover`, `focus-visible`, `active`, `selected`, `disabled`,
 * `submitting`, `pass`, `fail`, `empty`, `error`, `edge`) with a stub recorder
 * slot and MSW-mocked services, plus the a11y assertions (status live region,
 * focus to the step heading anchor, position in text, non-colour verdicts).
 *
 * The stub slot renders the slot props and drives `onTake` / `onRetry` /
 * `onDiscard`; the real `PitchRecorder` is wired behind the slot in
 * `PitchRecorderSlot.integration.test.tsx`.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue } from "features/auth";
import type { PitchTake, PitchVerdict } from "shared/components";
import { server } from "src/mocks/server";
import {
  FAIL_TITLE,
  IN_PROGRESS_TITLE,
  PASS_TITLE,
  RETRY_LAST_DRILL_LABEL,
  SELF_CHECK_TITLE,
  TONE_GATE_STORAGE_KEY,
  ToneGateWizard,
  readToneGateProgress,
  saveToneGateProgress,
} from "features/tone-gate";
import { CONFIRM_PASS_FALLBACK } from "../../constants";
import type { DrillRecorderSlotProps, ToneGateAttemptResponse, ToneGateDrill } from "../../types";

const STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";
const DRILLS_URL = "http://localhost:3001/api/v1/tone-gate/drills";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/tone-gate/attempts";
const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

function phaseGate(overrides: Record<string, unknown> = {}) {
  return {
    id: "pg-guest",
    currentPhase: 1,
    phase1Passed: false,
    phase2Passed: false,
    phase3Passed: false,
    phase4Unlocked: false,
    qualificationScore: null,
    placedPhase: null,
    phase1Retention: null,
    phase2Retention: null,
    phase3Retention: null,
    gateCriteria: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 2, verdict: "pass", label: "má — rising" },
  ],
  summary: "Both syllables matched the target contour.",
};

const FAILING_PAIR = { id: "gate-02", pairText: "词2", tonePattern: "2+3" };

function makeDrill(index: number): ToneGateDrill {
  const firstTone = ((index - 1) % 4) + 1;
  const secondTone = (index % 4) + 1;
  return {
    id: `gate-${String(index).padStart(2, "0")}`,
    chinese: `词${index}`,
    firstPinyin: `p${index}`,
    secondPinyin: `q${index}`,
    firstTone,
    secondTone,
    tonePattern: `${firstTone}+${secondTone}`,
    audioRef: `audio/tone-gate/gate-${String(index).padStart(2, "0")}.mp3`,
  };
}

function makeDrills(count: number): ToneGateDrill[] {
  return Array.from({ length: count }, (_, i) => makeDrill(i + 1));
}

let takeCounter = 0;
function nextTake(): PitchTake {
  takeCounter += 1;
  return {
    takeId: `take-${takeCounter}`,
    audio: new Blob(["audio-bytes"], { type: "audio/webm" }),
    f0: [
      { tMs: 0, hz: 200 },
      { tMs: 400, hz: 240 },
    ],
    durationMs: 800,
  };
}

/** Stub slot: renders props and drives the wizard callbacks (jsdom has no microphone). */
function stubRecorderSlot(props: DrillRecorderSlotProps) {
  return (
    <div data-testid="stub-recorder">
      <span data-testid="slot-drill">{props.drill.pairText}</span>
      <span data-testid="slot-pinyin">{props.drill.pinyin}</span>
      <span data-testid="slot-tone-pattern">{props.drill.tonePattern}</span>
      <span data-testid="slot-evaluating">{String(props.evaluating)}</span>
      <span data-testid="slot-disabled">{String(props.disabled)}</span>
      <span data-testid="slot-error">{props.error?.code ?? ""}</span>
      <span data-testid="slot-error-message">{props.error?.message ?? ""}</span>
      <span data-testid="slot-verdict">{props.verdict?.summary ?? ""}</span>
      <span data-testid="slot-target">
        {props.target.map((p) => `${p.t}@${p.level}`).join(",")}
      </span>
      <span data-testid="slot-take">{props.take ? props.take.takeId : ""}</span>
      <button type="button" onClick={() => props.onTake(nextTake())}>
        Simulate take
      </button>
      <button type="button" onClick={props.onRetry}>
        Retry scoring
      </button>
      <button type="button" onClick={props.onDiscard}>
        Discard take
      </button>
    </div>
  );
}

let lastPathname = "";
function LocationProbe() {
  lastPathname = useLocation().pathname;
  return null;
}

function renderWizard() {
  lastPathname = "";
  return render(
    <AuthContext.Provider value={GUEST_AUTH}>
      <MemoryRouter initialEntries={["/start/tone"]}>
        <LocationProbe />
        <ToneGateWizard recorderSlot={stubRecorderSlot} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

type TestUser = ReturnType<typeof userEvent.setup>;

async function goToStep3(user: TestUser) {
  await screen.findByRole("heading", { level: 1, name: "Initials and finals" });
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" });
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  takeCounter = 0;
  server.use(
    http.get(PHASE_GATE_URL, () => HttpResponse.json(phaseGate())),
    http.get(STATUS_URL, () => HttpResponse.json({ passed: false })),
    http.get(DRILLS_URL, () => HttpResponse.json(makeDrills(2))),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("ToneGateWizard — default, hover, active and step 1–2 reference", () => {
  it("default: renders step 1 with step progress, live region and Continue", async () => {
    renderWizard();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Initials and finals" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Tone gate progress" })).toHaveAttribute(
      "aria-valuenow",
      "25",
    );
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-atomic", "true");
    expect(status).toHaveTextContent("Step 1 of 4: Initials and finals");
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(screen.getByText("Initials")).toBeInTheDocument();
    expect(screen.getByText("Finals")).toBeInTheDocument();
  });

  it("hover: the CTA stays operable and drill chips are static spans (no interactive chip)", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByRole("heading", { level: 1, name: "Initials and finals" });
    const cta = screen.getByRole("button", { name: "Continue" });
    await user.hover(cta);
    expect(cta).toBeEnabled();

    await goToStep3(user);
    const chip = screen.getByText("p1");
    expect(chip.tagName).toBe("SPAN");
    expect(chip).not.toHaveAttribute("aria-pressed");
    await user.hover(chip);
    expect(screen.queryByRole("button", { name: "p1" })).not.toBeInTheDocument();
  });

  it("active: one click on Continue advances exactly one step (native button, no double-fire)", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByRole("heading", { level: 1, name: "Initials and finals" });

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 1, name: "Tone-pair drills" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Tone gate progress" })).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
    expect(screen.getByText("Neutral tone")).toBeInTheDocument();
  });

  it("focus-visible: step change moves focus to the sr-only step heading anchor", async () => {
    const user = userEvent.setup();
    renderWizard();
    await screen.findByRole("heading", { level: 1, name: "Initials and finals" });

    await user.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" });

    await waitFor(() =>
      expect(document.activeElement).toHaveTextContent("Step 2 of 4: Four tones and neutral"),
    );
    expect(document.activeElement).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Continue" }).tagName).toBe("BUTTON");
    expect(screen.getByRole("button", { name: "Back" }).tagName).toBe("BUTTON");
  });
});

describe("ToneGateWizard — step 3 drills, disabled, submitting and selected", () => {
  it("selected: the current drill is the one rendered with its position stated in text", async () => {
    const user = userEvent.setup();
    server.use(http.get(DRILLS_URL, () => HttpResponse.json(makeDrills(20))));
    server.use(
      http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "in_progress", verdict: VERDICT })),
    );
    renderWizard();
    await goToStep3(user);

    expect(screen.getByText("Drill 1 of 20")).toBeInTheDocument();
    expect(screen.getByTestId("slot-drill")).toHaveTextContent("词1");
    expect(screen.getByTestId("slot-tone-pattern")).toHaveTextContent("1+2");
    expect(screen.getByTestId("slot-target").textContent).toContain("0@5");
    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute("aria-valuenow", "75");

    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    await waitFor(() =>
      expect(screen.getByTestId("slot-verdict")).toHaveTextContent(VERDICT.summary),
    );
    expect(screen.getByRole("status")).toHaveTextContent(VERDICT.summary);

    await user.click(screen.getByRole("button", { name: "Next drill" }));
    expect(screen.getByText("Drill 2 of 20")).toBeInTheDocument();
    expect(screen.getByTestId("slot-drill")).toHaveTextContent("词2");
    expect(screen.getByTestId("slot-verdict")).toHaveTextContent("");
    expect(screen.getByRole("status")).toHaveTextContent("Drill 2 of 20");
  });

  it("disabled: the primary is disabled until a verdict and the slot locks while evaluating", async () => {
    const user = userEvent.setup();
    const gate = deferred<ToneGateAttemptResponse>();
    server.use(http.post(ATTEMPTS_URL, () => gate.promise.then((body) => HttpResponse.json(body))));
    renderWizard();
    await goToStep3(user);

    expect(screen.getByRole("button", { name: "Next drill" })).toBeDisabled();
    expect(screen.getByTestId("slot-disabled")).toHaveTextContent("false");

    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    expect(screen.getByTestId("slot-evaluating")).toHaveTextContent("true");
    expect(screen.getByTestId("slot-disabled")).toHaveTextContent("true");
    expect(screen.getByRole("button", { name: "Next drill" })).toBeDisabled();

    await act(async () => {
      gate.resolve({ status: "in_progress", verdict: VERDICT });
    });
    await waitFor(() => expect(screen.getByTestId("slot-evaluating")).toHaveTextContent("false"));
    expect(screen.getByRole("button", { name: "Next drill" })).toBeEnabled();
  });

  it("submitting: Scoring… announcement, double-submit guarded, then the server verdict", async () => {
    const user = userEvent.setup();
    const gate = deferred<ToneGateAttemptResponse>();
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return gate.promise.then((body) => HttpResponse.json(body));
      }),
    );
    renderWizard();
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    expect(posts).toBe(1);
    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    expect(posts).toBe(1);
    expect(screen.getByRole("status")).toHaveTextContent("Scoring…");
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();

    await act(async () => {
      gate.resolve({ status: "in_progress", verdict: VERDICT });
    });
    await waitFor(() =>
      expect(screen.getByTestId("slot-verdict")).toHaveTextContent(VERDICT.summary),
    );
    expect(screen.getByRole("status")).toHaveTextContent(VERDICT.summary);
    expect(screen.getByRole("button", { name: "Back" })).toBeEnabled();
  });
});

describe("ToneGateWizard — pass, fail and step-4 result", () => {
  function resultHandlers(finalStatus: "passed" | "retry") {
    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        const form = await request.formData();
        const drillId = String(form.get("drillId"));
        if (drillId !== "gate-02") {
          return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
        }
        if (finalStatus === "passed") {
          return HttpResponse.json({ status: "passed", verdict: VERDICT });
        }
        return HttpResponse.json({
          status: "retry",
          verdict: VERDICT,
          failingPairs: [FAILING_PAIR],
        });
      }),
    );
  }

  async function completeTwoDrills(user: TestUser) {
    await goToStep3(user);
    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    await waitFor(() =>
      expect(screen.getByTestId("slot-verdict")).toHaveTextContent(VERDICT.summary),
    );
    await user.click(screen.getByRole("button", { name: "Next drill" }));
    await screen.findByText("Drill 2 of 2");
    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    await waitFor(() =>
      expect(screen.getByTestId("slot-verdict")).toHaveTextContent(VERDICT.summary),
    );
    await user.click(screen.getByRole("button", { name: "See result" }));
    await screen.findByRole("heading", { level: 1, name: "Your gate result" });
  }

  it("pass: confirms via GET status, shows pass text + clear progress, and links to the goal router when track is null", async () => {
    const user = userEvent.setup();
    resultHandlers("passed");
    let statusCalls = 0;
    server.use(http.get(STATUS_URL, () => HttpResponse.json({ passed: statusCalls++ > 0 })));

    renderWizard();
    await completeTwoDrills(user);

    await waitFor(() => expect(screen.getByText(PASS_TITLE)).toBeInTheDocument());
    expect(statusCalls).toBe(2);
    expect(screen.getByRole("status")).toHaveTextContent(PASS_TITLE);
    expect(screen.getByRole("progressbar", { name: "Tone gate progress" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    expect(localStorage.getItem(TONE_GATE_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Choose your track" }));
    expect(lastPathname).toBe("/start");
  });

  it("pass: with a track present the pass CTA goes to the dashboard", async () => {
    const user = userEvent.setup();
    resultHandlers("passed");
    let statusCalls = 0;
    server.use(
      http.get(PHASE_GATE_URL, () =>
        HttpResponse.json(phaseGate({ currentPhase: 4, track: "fast_casual" })),
      ),
      http.get(STATUS_URL, () => HttpResponse.json({ passed: statusCalls++ > 0 })),
    );

    renderWizard();
    await completeTwoDrills(user);

    await waitFor(() => expect(screen.getByText(PASS_TITLE)).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Back to Today" }));
    expect(lastPathname).toBe("/");
  });

  it("fail: shows the failing pairs from the server and Retry returns to step 3 at that drill", async () => {
    const user = userEvent.setup();
    resultHandlers("retry");

    renderWizard();
    await completeTwoDrills(user);

    expect(screen.getByText(FAIL_TITLE)).toBeInTheDocument();
    expect(screen.getByText("词2")).toBeInTheDocument();
    expect(screen.getByText("Pair gate-02")).toBeInTheDocument();
    expect(screen.getByText("Tone pattern 2+3")).toBeInTheDocument();
    expect(screen.getByText("2+3")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(FAIL_TITLE);

    await user.click(screen.getByRole("button", { name: "Retry the drills" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Drill 2 of 2")).toBeInTheDocument();
    expect(screen.getByTestId("slot-verdict")).toHaveTextContent("");
    expect(screen.getByRole("button", { name: "See result" })).toBeDisabled();
  });

  it("in_progress on the last drill: retryable result returns to the last drill, never the confirm-pass dead end", async () => {
    const user = userEvent.setup();
    let statusCalls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        statusCalls += 1;
        return HttpResponse.json({ passed: false });
      }),
      http.post(ATTEMPTS_URL, () => HttpResponse.json({ status: "in_progress", verdict: VERDICT })),
    );

    renderWizard();
    await completeTwoDrills(user);

    expect(screen.getByText(IN_PROGRESS_TITLE)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(IN_PROGRESS_TITLE);
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByText(CONFIRM_PASS_FALLBACK)).not.toBeInTheDocument();
    // No confirm-pass status re-read: in_progress never routes to confirmPass.
    expect(statusCalls).toBe(1);

    await user.click(screen.getByRole("button", { name: RETRY_LAST_DRILL_LABEL }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Drill 2 of 2")).toBeInTheDocument();
    expect(screen.getByTestId("slot-take")).toHaveTextContent("");
    expect(screen.getByRole("button", { name: "See result" })).toBeDisabled();
    expect(screen.queryByText(IN_PROGRESS_TITLE)).not.toBeInTheDocument();
  });

  it("error: a pass the server does not confirm renders an error, never a pass", async () => {
    const user = userEvent.setup();
    resultHandlers("passed");
    let confirmed = false;
    server.use(
      http.get(STATUS_URL, () => {
        if (!confirmed) return HttpResponse.json({ passed: false });
        return HttpResponse.json({ passed: true });
      }),
    );

    renderWizard();
    await completeTwoDrills(user);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Couldn't confirm your result" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();

    confirmed = true;
    await user.click(screen.getByRole("button", { name: "Try Again" }));
    await waitFor(() => expect(screen.getByText(PASS_TITLE)).toBeInTheDocument());
  });
});

describe("ToneGateWizard — empty and guest self-check", () => {
  it("empty: no drills returned shows Empty with a working Check again action (no dead end)", async () => {
    const user = userEvent.setup();
    let drillsCalls = 0;
    server.use(
      http.get(DRILLS_URL, () => {
        drillsCalls += 1;
        return HttpResponse.json(drillsCalls === 1 ? [] : makeDrills(1));
      }),
    );

    renderWizard();
    await goToStep3(user);

    expect(screen.getByText("No tone-pair drills available")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next drill" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Check again" }));
    await waitFor(() => expect(screen.getByTestId("slot-drill")).toHaveTextContent("词1"));
    expect(screen.getByText("Drill 1 of 1")).toBeInTheDocument();
  });

  it("empty: a guest 4th attempt renders the server's self-check guidance with no pass, token or queue", async () => {
    const user = userEvent.setup();
    let posts = 0;
    const nextStep = "Review the tone pairs and come back after your daily attempts reset.";
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return HttpResponse.json({ status: "self_check", nextStep });
      }),
    );

    renderWizard();
    await goToStep3(user);
    await user.click(screen.getByRole("button", { name: "Simulate take" }));

    await screen.findByRole("heading", { level: 1, name: "Your gate result" });
    expect(posts).toBe(1);
    expect(screen.getByText(SELF_CHECK_TITLE)).toBeInTheDocument();
    expect(screen.getByText(nextStep)).toBeInTheDocument();
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Choose your track" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(SELF_CHECK_TITLE);

    // Reviewing the tone pairs and returning to step 3 keeps the controls locked.
    await user.click(screen.getByRole("button", { name: "Review the tone pairs" }));
    await screen.findByRole("heading", { level: 1, name: "Initials and finals" });
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" });
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" });

    expect(screen.getByTestId("slot-disabled")).toHaveTextContent("true");
    expect(screen.getByText(SELF_CHECK_TITLE)).toBeInTheDocument();
    expect(screen.getByText(nextStep)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next drill" })).toBeDisabled();
    expect(posts).toBe(1);
    // The take was cleared on the step-4 transition (F-02); returning to step 3
    // through the review path (which does not clear) shows no retained take.
    expect(screen.getByTestId("slot-take")).toHaveTextContent("");
  });
});

describe("ToneGateWizard — error and edge", () => {
  it("error: a failed load shows the error screen with retry (never a pass)", async () => {
    const user = userEvent.setup();
    let statusCalls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        statusCalls += 1;
        if (statusCalls === 1) {
          return HttpResponse.json(
            { code: "LOAD_ERROR", message: "Failed to load tone gate status" },
            { status: 500 },
          );
        }
        return HttpResponse.json({ passed: false });
      }),
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Couldn't load the tone gate" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Failed to load tone gate status")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try Again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Initials and finals" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();
  });

  it("error: a 504 SPEECH_API_LATENCY_EXCEEDED renders the retry fallback and resends the same key", async () => {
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

    renderWizard();
    await goToStep3(user);
    await user.click(screen.getByRole("button", { name: "Simulate take" }));

    await waitFor(() =>
      expect(screen.getByTestId("slot-error")).toHaveTextContent("SPEECH_API_LATENCY_EXCEEDED"),
    );
    expect(screen.getByTestId("slot-evaluating")).toHaveTextContent("false");
    expect(screen.getByTestId("slot-error-message")).toHaveTextContent(
      "Failed to score the take in time",
    );
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry scoring" }));
    await waitFor(() =>
      expect(screen.getByTestId("slot-verdict")).toHaveTextContent(VERDICT.summary),
    );
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[0]).toBe(keys[1]);
    expect(screen.getByTestId("slot-error")).toHaveTextContent("");
  });

  it("error: scorer unavailable and network failures surface as slot errors and never pass", async () => {
    const user = userEvent.setup();
    let mode: "unavailable" | "network" = "unavailable";
    server.use(
      http.post(ATTEMPTS_URL, () => {
        if (mode === "unavailable") {
          return HttpResponse.json(
            { code: "SCORER_UNAVAILABLE", message: "Scoring is unavailable" },
            { status: 503 },
          );
        }
        return HttpResponse.error();
      }),
    );

    renderWizard();
    await goToStep3(user);
    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    await waitFor(() =>
      expect(screen.getByTestId("slot-error")).toHaveTextContent("SCORER_UNAVAILABLE"),
    );
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Discard take" }));
    expect(screen.getByTestId("slot-error")).toHaveTextContent("");
    mode = "network";
    await user.click(screen.getByRole("button", { name: "Simulate take" }));
    await waitFor(() => expect(screen.getByTestId("slot-error")).toHaveTextContent("NETWORK"));
    expect(screen.getByRole("heading", { level: 1, name: "Tone-pair drills" })).toBeInTheDocument();
  });

  it("edge: resumes mid-drill from persisted progress and keeps the step persisted", async () => {
    const user = userEvent.setup();
    server.use(http.get(DRILLS_URL, () => HttpResponse.json(makeDrills(20))));
    saveToneGateProgress({ step: 3, drillIndex: 5 });

    const { container } = renderWizard();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Drill 6 of 20")).toBeInTheDocument();
    expect(screen.getByTestId("slot-drill")).toHaveTextContent("词6");
    expect(readToneGateProgress()).toEqual({ step: 3, drillIndex: 5 });

    // Layout invariants for 320px reflow: PageShell owns the measure, no inline max-width.
    expect(container.querySelector(".page-shell")).not.toBeNull();
    expect(container.querySelector("[style*='max-width']")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" });
    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByRole("heading", { level: 1, name: "Initials and finals" });
    expect(readToneGateProgress()).toEqual({ step: 1, drillIndex: 5 });
  });

  it("edge: an expired guest token re-enters the gate at step 1 without a pass", async () => {
    const user = userEvent.setup();
    let statusCalls = 0;
    server.use(
      http.get(STATUS_URL, () => {
        statusCalls += 1;
        if (statusCalls === 1) {
          return HttpResponse.json(
            { code: "UNAUTHORIZED", message: "Unauthorized access" },
            { status: 401 },
          );
        }
        return HttpResponse.json({ passed: false });
      }),
    );

    renderWizard();
    expect(
      await screen.findByRole("heading", { level: 2, name: "Couldn't load the tone gate" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try Again" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Initials and finals" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(PASS_TITLE)).not.toBeInTheDocument();
  });
});
