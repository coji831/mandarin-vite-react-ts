/**
 * @file AudioFirstStateView.test.tsx
 * @description Loading, empty and error surfaces (Epic 38 / Story 38-7).
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AudioFirstStateView } from "../components";

describe("AudioFirstStateView", () => {
  it("renders a busy skeleton while loading", () => {
    render(<AudioFirstStateView state="loading" />);
    expect(screen.getByLabelText("Loading audio-first session")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("renders the empty state", () => {
    render(<AudioFirstStateView state="empty" />);
    expect(screen.getByText("Nothing to listen to yet")).toBeInTheDocument();
  });

  it("renders a retryable error", async () => {
    const onRetry = vi.fn();
    render(<AudioFirstStateView state="error" message="boom" onRetry={onRetry} />);
    expect(screen.getByText("boom")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
