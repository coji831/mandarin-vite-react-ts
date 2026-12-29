/**
 * @file components/__tests__/ReadingView.test.tsx
 * @description The reader's frames (Epic 54 / Story 54-3): loading, error with retry, the ready
 * body's Play / Pause and Slower, the audio-unavailable line, and the finish-failed line.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReadingView, type PassageDetail, type ReadingViewProps } from "../ReadingView";

const PASSAGE: PassageDetail = {
  id: "p1",
  title: "在茶馆",
  hskLevel: 1,
  sentences: [
    {
      index: 0,
      text: "你好。",
      pinyin: "nǐ hǎo.",
      translation: "Hello.",
      words: [{ glyph: "你" }, { glyph: "好" }, { glyph: "。" }],
    },
  ],
};

function props(overrides: Partial<ReadingViewProps> = {}): ReadingViewProps {
  return {
    passage: PASSAGE,
    isLoading: false,
    hasError: false,
    onRetry: vi.fn(),
    onBack: vi.fn(),
    showPinyin: false,
    onShowPinyinChange: vi.fn(),
    showMeaning: false,
    onShowMeaningChange: vi.fn(),
    activeSentence: null,
    isPlaying: false,
    isAudioLoading: false,
    audioUnavailable: false,
    onTogglePlay: vi.fn(),
    onSlower: vi.fn(),
    onWordOpen: vi.fn(),
    onSentenceVisible: vi.fn(),
    restoreToSentence: null,
    onFinish: vi.fn(),
    isFinishing: false,
    finishFailed: false,
    ...overrides,
  };
}

describe("ReadingView states", () => {
  it("loading: Back and a Loading card, with no text controls", () => {
    render(<ReadingView {...props({ passage: null, isLoading: true })} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Finish reading" })).not.toBeInTheDocument();
  });

  it("error: names the failure and Try again calls retry", () => {
    const onRetry = vi.fn();
    render(<ReadingView {...props({ passage: null, hasError: true, onRetry })} />);

    expect(screen.getByText("This text could not be loaded.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("ReadingView ready body", () => {
  it("labels Play as Pause while the audio plays", () => {
    const { rerender } = render(<ReadingView {...props()} />);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();

    rerender(<ReadingView {...props({ isPlaying: true })} />);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("calls onSlower from the Slower control", () => {
    const onSlower = vi.fn();
    render(<ReadingView {...props({ onSlower })} />);

    fireEvent.click(screen.getByRole("button", { name: "Slower" }));
    expect(onSlower).toHaveBeenCalledTimes(1);
  });

  it("toggles Show meaning and reports its state through aria-expanded", () => {
    const onShowMeaningChange = vi.fn();
    render(<ReadingView {...props({ onShowMeaningChange })} />);

    const toggle = screen.getByRole("button", { name: "Show meaning" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(onShowMeaningChange).toHaveBeenCalledWith(true);
  });

  it("says audio is unavailable when the audio failed", () => {
    render(<ReadingView {...props({ audioUnavailable: true })} />);
    expect(screen.getByRole("status")).toHaveTextContent("Audio is not available right now.");
  });

  it("says the finish did not save and keeps Finish reading available", () => {
    const onFinish = vi.fn();
    render(<ReadingView {...props({ finishFailed: true, onFinish })} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not save that you finished. Try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Finish reading" }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("shows the empty-passage message when there are no sentences", () => {
    render(<ReadingView {...props({ passage: { ...PASSAGE, sentences: [] } })} />);
    expect(screen.getByText("This passage has no sentences yet.")).toBeInTheDocument();
  });
});
