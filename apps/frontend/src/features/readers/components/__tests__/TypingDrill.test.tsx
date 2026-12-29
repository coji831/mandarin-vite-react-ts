/**
 * @file components/__tests__/TypingDrill.test.tsx
 * @description TypingDrill (Epic 54 / Story 54-5): the typing frame's states, Next hidden on the
 * last word, the answer toggle, and Back and Done leaving the drill. Props only.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TypingDrill, type TypingDrillProps } from "../TypingDrill";

function props(overrides: Partial<TypingDrillProps> = {}): TypingDrillProps {
  return {
    status: "ready",
    current: { glyph: "喜欢", pinyin: "xǐhuan" },
    isLast: false,
    typed: "",
    onTypedChange: vi.fn(),
    revealed: false,
    onToggleAnswer: vi.fn(),
    meaning: undefined,
    onNext: vi.fn(),
    onRetry: vi.fn(),
    onLeave: vi.fn(),
    ...overrides,
  };
}

describe("TypingDrill", () => {
  it("shows the word, the Pinyin field and the controls of the frame", () => {
    render(<TypingDrill {...props()} />);

    expect(screen.getByText("喜欢")).toHaveAttribute("lang", "zh-Hans");
    expect(screen.getByRole("textbox", { name: "Pinyin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show answer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  it("passes what is typed up and does not check it", async () => {
    const onTypedChange = vi.fn();
    render(<TypingDrill {...props({ onTypedChange })} />);

    await userEvent.type(screen.getByRole("textbox", { name: "Pinyin" }), "x");

    expect(onTypedChange).toHaveBeenCalledWith("x");
  });

  it("hides Next on the last word", () => {
    render(<TypingDrill {...props({ isLast: true })} />);

    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  });

  it("toggles the answer and shows the pinyin with the meaning once it loads", () => {
    const { rerender } = render(<TypingDrill {...props({ revealed: true, meaning: undefined })} />);

    expect(screen.getByText("xǐhuan")).toBeInTheDocument();
    expect(screen.queryByText(/to like/)).not.toBeInTheDocument();

    rerender(<TypingDrill {...props({ revealed: true, meaning: "to like" })} />);
    expect(screen.getByText("xǐhuan · to like")).toBeInTheDocument();
  });

  it("marks Show answer as expanded only while the answer is shown", () => {
    const { rerender } = render(<TypingDrill {...props({ revealed: false })} />);
    expect(screen.getByRole("button", { name: "Show answer" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    rerender(<TypingDrill {...props({ revealed: true })} />);
    expect(screen.getByRole("button", { name: "Show answer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("calls Next and Show answer when pressed", async () => {
    const onNext = vi.fn();
    const onToggleAnswer = vi.fn();
    render(<TypingDrill {...props({ onNext, onToggleAnswer })} />);

    await userEvent.click(screen.getByRole("button", { name: "Show answer" }));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(onToggleAnswer).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("returns to the list from Back and from Done", async () => {
    const onLeave = vi.fn();
    render(<TypingDrill {...props({ onLeave })} />);

    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    await userEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(onLeave).toHaveBeenCalledTimes(2);
  });

  it("shows the loading state with no word", () => {
    render(<TypingDrill {...props({ status: "loading", current: null })} />);

    expect(screen.getByRole("status", { name: "Loading words" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Pinyin" })).not.toBeInTheDocument();
  });

  it("shows the error notice with Try again", async () => {
    const onRetry = vi.fn();
    render(<TypingDrill {...props({ status: "error", current: null, onRetry })} />);

    expect(screen.getByText("This text could not be loaded.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows the no-words notice when the texts give none", () => {
    render(<TypingDrill {...props({ status: "empty", current: null })} />);

    expect(screen.getByText("No words yet. Read a text first.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });
});
