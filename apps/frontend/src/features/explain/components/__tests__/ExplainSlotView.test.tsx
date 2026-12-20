/**
 * ExplainSlotView.test.tsx — Epic 42 / Story 42-7. The presentational slot renders every state
 * from props: collapsed default, loading, populated, truncated, empty, error, offline,
 * quota-exhausted (guest and signed-in), candidates, report-a-mistake, guest disabled, and the
 * feedback submit path.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ExplainSlotView, type ExplainSlotViewProps } from "../ExplainSlotView";

const noop = () => {};

const BASE: ExplainSlotViewProps = {
  panelId: "panel-1",
  expanded: false,
  phase: "idle",
  body: undefined,
  truncated: false,
  candidates: [],
  canReport: false,
  isGuest: false,
  feedbackPhase: "closed",
  feedbackNote: "",
  onToggle: noop,
  onRetry: noop,
  onChooseCandidate: noop,
  onOpenFeedback: noop,
  onCloseFeedback: noop,
  onFeedbackNoteChange: noop,
  onSubmitFeedback: noop,
};

function renderView(overrides: Partial<ExplainSlotViewProps>) {
  return render(<ExplainSlotView {...BASE} {...overrides} />);
}

describe("ExplainSlotView", () => {
  it("renders collapsed by default with a disclosure wired to its panel", () => {
    renderView({});
    const toggle = screen.getByRole("button", { name: "Explain this" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("panel-1");
    expect(document.getElementById("panel-1")).toBeNull();
  });

  it("calls onToggle when the disclosure is pressed", () => {
    const onToggle = vi.fn();
    renderView({ onToggle });
    fireEvent.click(screen.getByRole("button", { name: "Explain this" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("renders the loading state with aria-busy", () => {
    const { container } = renderView({ expanded: true, phase: "loading" });
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.getByText("Loading explanation")).toBeTruthy();
  });

  it("renders the populated body and the shortened marker when truncated", () => {
    renderView({ expanded: true, phase: "populated", body: "we / us", truncated: true });
    expect(screen.getByText("we / us")).toBeTruthy();
    expect(screen.getByText("Shortened")).toBeTruthy();
  });

  it("reserves the same bounded region in loading and populated so the slot does not shift", () => {
    const { container, unmount } = renderView({ expanded: true, phase: "loading" });
    const loadingRegion = container.querySelector("#panel-1");
    expect(loadingRegion?.classList.contains("explain-slot__region")).toBe(true);
    expect(loadingRegion?.getAttribute("tabindex")).toBeNull();
    unmount();

    const { container: populated } = renderView({
      expanded: true,
      phase: "populated",
      body: "we / us",
    });
    const populatedRegion = populated.querySelector("#panel-1");
    expect(populatedRegion?.classList.contains("explain-slot__region")).toBe(true);
    // Populated is the one phase where the region scrolls with no focusable child, so it is focusable.
    expect(populatedRegion?.getAttribute("tabindex")).toBe("0");
    expect(populatedRegion?.getAttribute("aria-label")).toBe("Explanation");
  });

  it("renders the empty state", () => {
    renderView({ expanded: true, phase: "empty" });
    expect(screen.getByText("No explanation for this item yet")).toBeTruthy();
  });

  it("renders error and offline with a retry action", () => {
    const onRetry = vi.fn();
    const { unmount } = renderView({ expanded: true, phase: "error", onRetry });
    expect(screen.getByText("Explanation unavailable")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    unmount();

    renderView({ expanded: true, phase: "offline", onRetry });
    expect(screen.getByText("You are offline")).toBeTruthy();
  });

  it("keeps the loading block inside the reserved region", () => {
    const { container } = renderView({ expanded: true, phase: "loading" });
    const region = container.querySelector("#panel-1");
    expect(region?.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it("offline shows no report affordance for a signed-in user", () => {
    renderView({ expanded: true, phase: "offline", canReport: true });
    expect(screen.queryByRole("button", { name: "Report a mistake" })).toBeNull();
    expect(screen.queryByRole("form", { name: "Report a mistake" })).toBeNull();
  });

  it("offline shows no report affordance for a guest either", () => {
    renderView({ expanded: true, phase: "offline", isGuest: true });
    expect(screen.queryByRole("button", { name: "Report a mistake" })).toBeNull();
    expect(screen.queryByText("Sign in to report a mistake.")).toBeNull();
  });

  it("renders the quota state as a sign-in prompt for guests and an alert for users", () => {
    const { unmount } = render(
      <MemoryRouter>
        <ExplainSlotView {...BASE} expanded phase="quota-exhausted" isGuest />
      </MemoryRouter>,
    );
    expect(screen.getByText("Explain limit reached")).toBeTruthy();
    unmount();

    renderView({ expanded: true, phase: "quota-exhausted", isGuest: false });
    expect(screen.getByText("Explain limit reached")).toBeTruthy();
    expect(screen.getByText(/Try again tomorrow/)).toBeTruthy();
  });

  it("renders candidate cards and chooses one on click", () => {
    const onChooseCandidate = vi.fn();
    const candidate = { contentId: "我", kind: "word", score: 0.6, matchedBy: "bm25" as const };
    renderView({
      expanded: true,
      phase: "candidates",
      candidates: [candidate],
      onChooseCandidate,
    });
    expect(screen.getByText("Did you mean one of these?")).toBeTruthy();
    fireEvent.click(screen.getByText("我"));
    expect(onChooseCandidate).toHaveBeenCalledWith(candidate);
  });

  it("disables report for guests with a sign-in prompt", () => {
    renderView({ expanded: true, phase: "populated", body: "we", isGuest: true });
    const report = screen.getByRole("button", { name: "Report a mistake" }) as HTMLButtonElement;
    expect(report.disabled).toBe(true);
    expect(report.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getByText("Sign in to report a mistake.")).toBeTruthy();
  });

  it("opens the report form for signed-in users and submits the note", () => {
    const onSubmitFeedback = vi.fn();
    const onFeedbackNoteChange = vi.fn();
    renderView({
      expanded: true,
      phase: "populated",
      body: "we",
      canReport: true,
      feedbackPhase: "open",
      feedbackNote: "gloss",
      onSubmitFeedback,
      onFeedbackNoteChange,
    });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "new" } });
    expect(onFeedbackNoteChange).toHaveBeenCalledWith("new");
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));
    expect(onSubmitFeedback).toHaveBeenCalledTimes(1);
  });

  it("shows the failed and sent feedback outcomes", () => {
    const { unmount } = renderView({
      expanded: true,
      phase: "populated",
      body: "we",
      canReport: true,
      feedbackPhase: "failed",
    });
    expect(screen.getByText("Report not sent")).toBeTruthy();
    unmount();

    renderView({
      expanded: true,
      phase: "populated",
      body: "we",
      canReport: true,
      feedbackPhase: "sent",
    });
    expect(screen.getByText("Thanks, the report was sent.")).toBeTruthy();
  });
});
