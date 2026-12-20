/**
 * @file components/CarryoverSummary/__tests__/CarryoverSummary.test.tsx
 * @description Component tests for the carryover summary (Epic 41 / Story 41-7): guest renders
 * nothing, loading renders the skeleton and busy region, error renders the Alert with the stated
 * reason and the manual-placement action, ready renders the counts, the audio statement and the
 * four-tier residual, and zero counts render as zeros.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CARRYOVER_ERROR_REASON, MANUAL_PLACEMENT_ACTION } from "../../../constants";
import { CarryoverSummary } from "../CarryoverSummary";

const SUMMARY = {
  carriedAudioCount: 300,
  carriedRecognitionCount: 120,
  residualByTier: {
    tier_1_recognition: 14,
    tier_2_handwriting: 9,
    tier_3_grammar: 6,
    tier_4_unseen_hsk: 88,
  },
};

describe("CarryoverSummary", () => {
  it("renders nothing for a guest", () => {
    const { container } = render(<CarryoverSummary status="guest" summary={null} reason={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders a busy region while loading", () => {
    render(<CarryoverSummary status="loading" summary={null} reason={null} />);

    expect(screen.getByRole("region", { name: "Carryover summary" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "What carried over" }),
    ).toBeInTheDocument();
  });

  it("renders the carried counts, the audio statement and the four-tier residual when ready", () => {
    render(<CarryoverSummary status="ready" summary={SUMMARY} reason={null} />);

    expect(screen.getByText("Spoken words carried")).toBeInTheDocument();
    expect(screen.getByText("300", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("120", { selector: "p" })).toBeInTheDocument();
    expect(
      screen.getByText("Beginner audio intro is skipped for 300 spoken words you already know."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText("88", { selector: "span" })).toBeInTheDocument();
  });

  it("renders zero counts as zeros when the summary is empty", () => {
    const empty = {
      carriedAudioCount: 0,
      carriedRecognitionCount: 0,
      residualByTier: {
        tier_1_recognition: 0,
        tier_2_handwriting: 0,
        tier_3_grammar: 0,
        tier_4_unseen_hsk: 0,
      },
    };
    render(<CarryoverSummary status="ready" summary={empty} reason={null} />);

    expect(screen.getAllByText("0", { selector: "span" })).toHaveLength(4);
    expect(screen.getAllByText("0", { selector: "p" })).toHaveLength(2);
  });

  it("renders the stated reason in an alert on error and fires manual placement", async () => {
    const onManualPlacement = vi.fn();
    render(
      <CarryoverSummary
        status="error"
        summary={null}
        reason={CARRYOVER_ERROR_REASON}
        onManualPlacement={onManualPlacement}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(CARRYOVER_ERROR_REASON);
    await userEvent.click(screen.getByRole("button", { name: MANUAL_PLACEMENT_ACTION }));
    expect(onManualPlacement).toHaveBeenCalledTimes(1);
  });
});
