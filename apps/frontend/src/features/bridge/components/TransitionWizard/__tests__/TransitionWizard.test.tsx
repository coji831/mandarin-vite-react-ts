/**
 * @file components/TransitionWizard/__tests__/TransitionWizard.test.tsx
 * @description Component tests for the transition wizard (Epic 41 / Story 41-8): guest gets a
 * heading only, loading shows the skeleton, the carryover error states its reason, "Step N of 4" and
 * the live region, the Tier 2 badge without a lock, the Daily Bridge Cap tooltip, the confirm
 * action and the result step.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { AudioFirstTrackState } from "features/audio-first";
import {
  CARRYOVER_ERROR_REASON,
  DAILY_BRIDGE_CAP_TOOLTIP,
  TIER_2_UNLOCK_BADGE,
} from "../../../constants";
import type { UseBridgeTransitionResult } from "../../../hooks";
import { TransitionWizard, type TransitionWizardProps } from "../TransitionWizard";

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

const TRANSITION = {
  transitionId: "t-1",
  fromTrack: "fast_casual",
  toTrack: "standard_hsk",
  targetHskLevel: 1,
  carriedAudioCount: 300,
  carriedRecognitionCount: 120,
  dailyBridgeCap: 10,
  queueItemCount: 29,
  confirmedAt: null,
};

function props(overrides: Partial<TransitionWizardProps> = {}): TransitionWizardProps {
  return {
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
    track: FAST_CASUAL_TRACK,
    handleContinue: vi.fn(),
    handleBack: vi.fn(),
    handleConfirm: vi.fn(),
    ...overrides,
  } as TransitionWizardProps;
}

const FAST_CASUAL_TRACK: AudioFirstTrackState = {
  status: "fast_casual",
  isFastCasual: true,
  isLoading: false,
  refetch: vi.fn(),
};
const STANDARD_TRACK: AudioFirstTrackState = {
  status: "standard",
  isFastCasual: false,
  isLoading: false,
  refetch: vi.fn(),
};
const LOADING_TRACK: AudioFirstTrackState = {
  status: "loading",
  isFastCasual: false,
  isLoading: true,
  refetch: vi.fn(),
};
const UNKNOWN_TRACK: AudioFirstTrackState = {
  status: "unknown",
  isFastCasual: false,
  isLoading: false,
  refetch: vi.fn(),
};

describe("TransitionWizard", () => {
  it("tells a guest to sign in, under one heading", () => {
    render(
      <TransitionWizard
        {...props({
          carryover: { status: "guest", summary: null, reason: null, retry: vi.fn() },
        })}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Switch your study path" })).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the Step 1 of 4 position in text and a live announcement", () => {
    render(<TransitionWizard {...props()} />);

    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Step 1 of 4: Review carryover");
    expect(screen.getByText(/Beginner audio intro is skipped for 300 spoken words/)).toBeVisible();
  });

  it("shows the skeleton while loading", () => {
    render(
      <TransitionWizard
        {...props({
          carryover: { status: "loading", summary: null, reason: null, retry: vi.fn() },
        })}
      />,
    );
    expect(screen.getByLabelText("Loading your carried-over progress")).toBeInTheDocument();
  });

  it("states the reason and the manual-placement action on error", async () => {
    const onManualPlacement = vi.fn();
    render(
      <TransitionWizard
        {...props({
          carryover: {
            status: "error",
            summary: null,
            reason: CARRYOVER_ERROR_REASON,
            retry: vi.fn(),
          },
          onManualPlacement,
        })}
      />,
    );

    expect(screen.getByText(CARRYOVER_ERROR_REASON)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Set my level manually" }));
    expect(onManualPlacement).toHaveBeenCalledTimes(1);
  });

  it("shows the Tier 2 unlock badge and no lock icon on step 2", () => {
    const { container } = render(<TransitionWizard {...props({ step: 2 })} />);

    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    expect(screen.getByText(TIER_2_UNLOCK_BADGE)).toBeInTheDocument();
    expect(container.querySelector('[data-icon="lock"]')).toBeNull();
  });

  it("attaches the Daily Bridge Cap tooltip on the cap step and confirms", async () => {
    const handleConfirm = vi.fn();
    render(<TransitionWizard {...props({ step: 3, handleConfirm })} />);

    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();
    await userEvent.hover(screen.getByText("Daily Bridge Cap"));
    expect(await screen.findByText(DAILY_BRIDGE_CAP_TOOLTIP)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Confirm switch" }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it("offers a retry from the pending state", () => {
    render(<TransitionWizard {...props({ step: 3, confirmStatus: "pending" })} />);

    expect(screen.getByText("Your switch is not confirmed yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try confirming again" })).toBeEnabled();
  });

  it("gates a Standard learner: the not-available state, no Confirm button, no action", () => {
    const handleConfirm = vi.fn();
    render(<TransitionWizard {...props({ track: STANDARD_TRACK, step: 3, handleConfirm })} />);

    expect(screen.getByText("This switch is not available on your path")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The switch moves Fast Casual learners to Standard HSK. Your path is already Standard HSK.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirm switch" })).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(handleConfirm).not.toHaveBeenCalled();
  });

  it("shows the loading skeleton, not the gate, while the track is resolving", () => {
    render(<TransitionWizard {...props({ track: LOADING_TRACK })} />);

    expect(screen.getByLabelText("Loading your carried-over progress")).toBeInTheDocument();
    expect(screen.queryByText("This switch is not available on your path")).toBeNull();
  });

  it("shows the neutral error with a retry, and no Standard copy, when the track is unknown", async () => {
    const handleConfirm = vi.fn();
    const refetch = vi.fn();
    render(
      <TransitionWizard
        {...props({ track: { ...UNKNOWN_TRACK, refetch }, step: 3, handleConfirm })}
      />,
    );

    expect(screen.getByText("Your track could not be checked")).toBeInTheDocument();
    expect(
      screen.getByText(
        "We could not confirm your learning track. Nothing has changed. Try again when the connection is back.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("This switch is not available on your path")).toBeNull();
    expect(screen.queryByRole("button", { name: "Confirm switch" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Try checking again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(handleConfirm).not.toHaveBeenCalled();
  });

  it("links the refusal to the goal router as the terminal way forward", () => {
    render(
      <MemoryRouter>
        <TransitionWizard {...props({ step: 3, confirmStatus: "refused" })} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Choose a learning goal" })).toHaveAttribute(
      "href",
      "/start",
    );
  });

  it("shows the exact refusal copy with no retry for a Fast Casual 409 refusal", () => {
    const handleConfirm = vi.fn();
    render(
      <MemoryRouter>
        <TransitionWizard {...props({ step: 3, confirmStatus: "refused", handleConfirm })} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Your switch was not confirmed")).toBeInTheDocument();
    expect(
      screen.getByText("This switch is only available from Fast Casual. Nothing has changed."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirm switch" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Try confirming again" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.queryByText("Failed to confirm bridge transition")).toBeNull();
    expect(handleConfirm).not.toHaveBeenCalled();
  });

  it("shows the confirmed result on step 4 with no back action", () => {
    render(
      <TransitionWizard
        {...props({
          step: 4,
          confirmStatus: "confirmed",
          transition: TRANSITION as UseBridgeTransitionResult["transition"],
        })}
      />,
    );

    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(screen.getByText("29 bridge items queued.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });
});
