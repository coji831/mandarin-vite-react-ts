/**
 * @file components/TransitionWizard/__tests__/TransitionTrackGate.integration.test.tsx
 * @description Integration test (Epic 48 bug fix) for the track gate on the transition wizard: the
 * real `useAudioFirstTrack` hook reads the phase gate over MSW and feeds the presentational
 * `TransitionWizard`. A failed gate read (HTTP 500) must show the neutral "could not be checked"
 * error with a retry, and must never show the Standard not-available copy or any confirm control.
 * Retry re-reads the gate and proceeds once the read succeeds.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "src/mocks/server";
import { useAudioFirstTrack } from "features/audio-first";
import { TransitionWizard, type TransitionWizardProps } from "../TransitionWizard";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";

const TRACK_UNKNOWN_TITLE = "Your track could not be checked";
const TRACK_UNKNOWN_REASON =
  "We could not confirm your learning track. Nothing has changed. Try again when the connection is back.";
const TRACK_UNKNOWN_ACTION = "Try checking again";
const STANDARD_GATE_TITLE = "This switch is not available on your path";

const GATE_BODY = {
  id: "pg-1",
  currentPhase: 4,
  phase1Passed: true,
  phase2Passed: true,
  phase3Passed: true,
  phase4Unlocked: true,
  qualificationScore: 95,
  placedPhase: null,
  phase1Retention: 92,
  phase2Retention: 88,
  phase3Retention: 85,
  gateCriteria: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const SUMMARY = {
  carriedAudioCount: 300,
  carriedRecognitionCount: 120,
  residualByTier: {
    tier_1_recognition: 14,
    tier_2_handwriting: 9,
    tier_3_grammar: 6,
    tier_4_unseen_hsk: 0,
  },
};

function WizardWithRealTrack() {
  const track = useAudioFirstTrack();
  const props: TransitionWizardProps = {
    step: 1,
    confirmStatus: "idle",
    transition: null,
    replayed: false,
    carryover: { status: "ready", summary: SUMMARY, reason: null, retry: vi.fn() },
    queue: {
      status: "ready",
      rows: [],
      dailyBridgeCap: 10,
      reason: null,
      retry: vi.fn(),
      complete: vi.fn(),
    },
    track,
    handleContinue: vi.fn(),
    handleBack: vi.fn(),
    handleConfirm: vi.fn(),
  } as TransitionWizardProps;
  return <TransitionWizard {...props} />;
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => localStorage.clear());
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("TransitionWizard track gate with a real gate read", () => {
  it("shows the neutral error, never the Standard copy, when the gate read returns 500", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json({ error: "unavailable" }, { status: 500 })),
    );

    render(<WizardWithRealTrack />);

    expect(await screen.findByText(TRACK_UNKNOWN_TITLE)).toBeInTheDocument();
    expect(screen.getByText(TRACK_UNKNOWN_REASON)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: TRACK_UNKNOWN_ACTION })).toBeEnabled();
    expect(screen.queryByText(STANDARD_GATE_TITLE)).toBeNull();
    expect(screen.queryByRole("button", { name: "Confirm switch" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });

  it("re-reads the gate from the retry action and proceeds once the read succeeds", async () => {
    let reads = 0;
    server.use(
      http.get(PHASE_GATE_URL, () => {
        reads += 1;
        if (reads === 1) return HttpResponse.json({ error: "unavailable" }, { status: 500 });
        return HttpResponse.json({ ...GATE_BODY, track: "fast_casual" });
      }),
    );

    render(<WizardWithRealTrack />);
    const retry = await screen.findByRole("button", { name: TRACK_UNKNOWN_ACTION });
    await userEvent.click(retry);

    await waitFor(() => expect(screen.getByText("Step 1 of 4")).toBeInTheDocument());
    expect(reads).toBe(2);
    expect(screen.queryByText(TRACK_UNKNOWN_TITLE)).toBeNull();
  });

  it("shows the Standard gate, with no confirm, for a confirmed Standard learner", async () => {
    server.use(
      http.get(PHASE_GATE_URL, () => HttpResponse.json({ ...GATE_BODY, track: "standard_hsk" })),
    );

    render(<WizardWithRealTrack />);

    expect(await screen.findByText(STANDARD_GATE_TITLE)).toBeInTheDocument();
    expect(screen.queryByText(TRACK_UNKNOWN_TITLE)).toBeNull();
    expect(screen.queryByRole("button", { name: "Confirm switch" })).toBeNull();
  });
});
