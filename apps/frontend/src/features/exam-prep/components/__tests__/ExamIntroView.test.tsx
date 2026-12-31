/**
 * ExamIntroView.test.tsx — Epic 55 / Story 55-12. The intro copy, the Begin and Not now actions, and the start states.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ExamIntroView } from "../ExamIntroView";

const copy = "40 questions, about 20 minutes. Optional. It does not lock or unlock anything.";

describe("ExamIntroView", () => {
  it("shows the copy, Begin and Not now", () => {
    render(<ExamIntroView status="idle" onBegin={vi.fn()} onNotNow={vi.fn()} />);
    expect(screen.getByText(copy)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Begin" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Not now" })).toBeTruthy();
  });

  it("calls onBegin and onNotNow", () => {
    const onBegin = vi.fn();
    const onNotNow = vi.fn();
    render(<ExamIntroView status="idle" onBegin={onBegin} onNotNow={onNotNow} />);
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(onBegin).toHaveBeenCalledTimes(1);
    expect(onNotNow).toHaveBeenCalledTimes(1);
  });

  it("disables Begin while loading and offline", () => {
    const { rerender } = render(
      <ExamIntroView status="loading" onBegin={vi.fn()} onNotNow={vi.fn()} />,
    );
    expect((screen.getByRole("button", { name: /Begin/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    rerender(<ExamIntroView status="offline" onBegin={vi.fn()} onNotNow={vi.fn()} />);
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Begin" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("shows the error alert with a retry that repeats the start", () => {
    const onBegin = vi.fn();
    render(<ExamIntroView status="error" onBegin={onBegin} onNotNow={vi.fn()} />);
    expect(screen.getByText("We could not load the exam. Try again.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onBegin).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state when the mock has no items", () => {
    render(<ExamIntroView status="empty" onBegin={vi.fn()} onNotNow={vi.fn()} />);
    expect(screen.getByText("No mock exam yet")).toBeTruthy();
  });
});
