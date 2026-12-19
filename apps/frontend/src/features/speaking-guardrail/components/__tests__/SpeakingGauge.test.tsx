/**
 * @file components/__tests__/SpeakingGauge.test.tsx
 * @description Component tests for the speaking gauge states (Epic 37 Story 37-5):
 * default readout, loading, empty + CTA, error + retry, over-target cap.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SpeakingGauge } from "../SpeakingGauge";

describe("SpeakingGauge", () => {
  it("shows the readout as text and a progressbar value", () => {
    render(<SpeakingGauge weekMinutes={45} targetMinutes={120} />);
    expect(screen.getByText("45 / 120 min")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Weekly speaking minutes" });
    expect(bar).toHaveAttribute("aria-valuenow", "38");
    expect(bar).toHaveAttribute("aria-valuetext", "45 of 120 minutes");
  });

  it("renders a busy skeleton while loading", () => {
    const { container } = render(<SpeakingGauge weekMinutes={0} targetMinutes={120} isLoading />);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("shows 0 / 120 with the start CTA when empty", async () => {
    const onStart = vi.fn();
    render(<SpeakingGauge weekMinutes={0} targetMinutes={120} onStartPrompt={onStart} />);
    expect(screen.getByText("0 / 120 min")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Start a 15-minute prompt" }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("shows an error alert with Retry", async () => {
    const onRetry = vi.fn();
    render(<SpeakingGauge weekMinutes={0} targetMinutes={120} hasError onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load your speaking minutes");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("caps the bar at 100 while the readout keeps the true number", () => {
    render(<SpeakingGauge weekMinutes={150} targetMinutes={120} />);
    expect(screen.getByText("150 / 120 min")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("Weekly target reached.")).toBeInTheDocument();
  });
});
