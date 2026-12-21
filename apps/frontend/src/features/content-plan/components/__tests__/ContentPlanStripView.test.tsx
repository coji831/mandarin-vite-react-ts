/**
 * ContentPlanStripView.test.tsx — Epic 44 / Story 44-07. The presentational strip renders from props only: hidden
 * renders nothing, the error Alert has an action only when a retry is supplied, and the secondary button appears only
 * when Made for you is available and a handler is given.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ContentDailyPlanSummary } from "@mandarin/shared-types";
import { ContentPlanStripView, contentTaskLabel } from "../ContentPlanStripView";

const SUMMARY: ContentDailyPlanSummary = {
  utcDay: "2026-12-21",
  tasks: [{ kind: "new_words", count: 3, available: true }],
  summaryText: null,
  nudge: null,
};

describe("ContentPlanStripView", () => {
  it("renders nothing when hidden", () => {
    const { container } = render(<ContentPlanStripView state="hidden" />);
    expect(container.firstChild).toBeNull();
  });

  it("omits the error retry action when no retry handler is given", () => {
    render(<ContentPlanStripView state="error" />);
    expect(screen.getByText("We could not load your plan")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("omits the Made for you button when that task is not available", () => {
    render(<ContentPlanStripView state="populated" summary={SUMMARY} onOpenMadeForYou={vi.fn()} />);
    expect(screen.getByText("3 new words")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Open Made for you" })).toBeNull();
  });

  it("labels each task from the server count", () => {
    expect(contentTaskLabel({ kind: "review_due", count: 2, available: true })).toBe(
      "2 due for review",
    );
    expect(contentTaskLabel({ kind: "new_words", count: 5, available: true })).toBe("5 new words");
    expect(contentTaskLabel({ kind: "made_for_you", count: null, available: true })).toBe(
      "Made for you lesson",
    );
  });
});
