/**
 * @file features/review/components/__tests__/ReviewComplete.test.tsx
 * @description Tests for the completion screen's ONE primary action (§1/BM-1):
 * a guest meets the single persistence ask here (post-rating), a registered
 * learner gets the next session in the same slot. Colour is never the sole
 * indicator of a rating, so the breakdown is text (no 🔴🟡🟢).
 *
 * Epic 35 / Story 35-15 (AC9): the writing-subset copy renders above the CTA
 * cluster only when `phaseGate.track === "standard_hsk"` (absent for
 * `fast_casual`, `null`, loading, and guests with no track), and no control
 * matches `/immersion/i`.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { WRITING_SUBSET_COPY } from "../../constants";
import { ReviewComplete } from "../ReviewComplete";

const { mockUsePhaseGate } = vi.hoisted(() => ({ mockUsePhaseGate: vi.fn() }));

vi.mock("shared/hooks", () => ({
  usePhaseGate: () => mockUsePhaseGate(),
}));

const RESULT = {
  pinyinCorrect: 3,
  pinyinTotal: 4,
  toneCorrect: 2,
  toneTotal: 3,
  ratings: { easy: 1, good: 2, again: 1 },
};

const NO_TRACK_GATE = {
  phaseGate: { id: "gate-1", currentPhase: 2, track: null },
  isLoading: false,
};

function renderComplete(props: Partial<React.ComponentProps<typeof ReviewComplete>> = {}) {
  return render(
    <MemoryRouter>
      <ReviewComplete
        result={RESULT}
        totalItems={4}
        onReviewAgain={vi.fn()}
        onBack={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  );
}

function trackGate(track: "standard_hsk" | "fast_casual" | null) {
  mockUsePhaseGate.mockReturnValue({
    phaseGate: { id: "gate-1", currentPhase: 2, track },
    isLoading: false,
  });
}

beforeEach(() => {
  mockUsePhaseGate.mockReturnValue(NO_TRACK_GATE);
});

describe("ReviewComplete", () => {
  it("gives a registered learner Review Again as the only primary", async () => {
    const onReviewAgain = vi.fn();
    renderComplete({ onReviewAgain });

    await userEvent.click(screen.getByRole("button", { name: "Review Again" }));
    expect(onReviewAgain).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: /Create an account to keep this queue/i }),
    ).toBeNull();
  });

  it("gives a guest the single persistence ask instead", () => {
    renderComplete({ isGuest: true });

    expect(
      screen.getByRole("button", { name: /Create an account to keep this queue/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Review Again" })).toBeNull();
  });

  it("labels the ratings in text — never colour or emoji alone", () => {
    renderComplete();

    expect(screen.getByText("Again:")).toBeInTheDocument();
    expect(screen.getByText("Good:")).toBeInTheDocument();
    expect(screen.getByText("Easy:")).toBeInTheDocument();
    expect(screen.queryByText(/🔴|🟡|🟢/)).toBeNull();
  });

  // ── Epic 35 / Story 35-15 (AC9): writing-subset copy ────────────────

  it("renders the writing-subset copy above the CTA cluster for standard_hsk", () => {
    trackGate("standard_hsk");
    renderComplete();

    const copy = screen.getByText(WRITING_SUBSET_COPY);
    expect(copy).toBeInTheDocument();
    const cta = screen.getByRole("button", { name: "Review Again" });
    expect(copy.compareDocumentPosition(cta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ["fast_casual", "fast_casual"],
    ["null track", null],
  ] as const)("omits the writing-subset copy for %s", (_label, track) => {
    trackGate(track);
    renderComplete();

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("omits the writing-subset copy while the phase gate is loading", () => {
    mockUsePhaseGate.mockReturnValue({ phaseGate: null, isLoading: true });
    renderComplete();

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("omits the writing-subset copy for a guest (no track) unless standard_hsk", () => {
    mockUsePhaseGate.mockReturnValue({
      phaseGate: { id: "guest-gate", currentPhase: 1, isGuest: true },
      isLoading: false,
    });
    renderComplete({ isGuest: true });

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("has no control matching /immersion/i", () => {
    trackGate("standard_hsk");
    const { container } = renderComplete();

    expect(screen.queryByRole("button", { name: /immersion/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /immersion/i })).toBeNull();
    expect(container.textContent).not.toMatch(/immersion/i);
  });
});
