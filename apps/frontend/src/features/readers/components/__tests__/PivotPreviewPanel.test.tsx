/**
 * @file components/__tests__/PivotPreviewPanel.test.tsx
 * @description Tests for the clean-hanzi preview panel (Epic 40 / Story 40-6): the confirm and
 * dismiss actions, the in-flight state, and the status-error retry.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PivotPreviewPanel } from "../PivotPreviewPanel";

describe("PivotPreviewPanel", () => {
  it("offers the preview with a primary confirm and a ghost dismiss", () => {
    render(
      <PivotPreviewPanel
        state="preview"
        confirming={false}
        onConfirm={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText("Try clean hànzi mode")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch to clean hànzi" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Not yet" })).toBeEnabled();
  });

  it("calls onConfirm when the learner switches", async () => {
    const onConfirm = vi.fn();
    render(
      <PivotPreviewPanel
        state="preview"
        confirming={false}
        onConfirm={onConfirm}
        onDismiss={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Switch to clean hànzi" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onDismiss when the learner says not yet", async () => {
    const onDismiss = vi.fn();
    const onConfirm = vi.fn();
    render(
      <PivotPreviewPanel
        state="preview"
        confirming={false}
        onConfirm={onConfirm}
        onDismiss={onDismiss}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Not yet" }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("shows the confirm as loading while the acknowledgment is in flight", () => {
    render(
      <PivotPreviewPanel state="preview" confirming onConfirm={vi.fn()} onDismiss={vi.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Switch to clean hànzi" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("shows the acknowledgment error with its own retry, not the status error copy", async () => {
    const onRetry = vi.fn();
    render(<PivotPreviewPanel state="acknowledge-error" onRetry={onRetry} />);

    expect(screen.getByText("Could not switch to clean hànzi")).toBeInTheDocument();
    expect(screen.queryByText("Could not load your reader status")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try switching again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the status error with a secondary retry", async () => {
    const onRetry = vi.fn();
    render(<PivotPreviewPanel state="error" onRetry={onRetry} />);

    expect(screen.getByText("Could not load your reader status")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
