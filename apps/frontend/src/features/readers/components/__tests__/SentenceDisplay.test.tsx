/**
 * @file components/__tests__/SentenceDisplay.test.tsx
 * @description The reader's sentence (Epic 54 / Story 54-3): every word is a button that opens the
 * word sheet; punctuation is never a button and stays with the word before it; "Show pinyin" and
 * "Show meaning" are controlled by the page; the active sentence is marked.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SentenceDisplay, type SentenceData } from "../SentenceDisplay";

const SENTENCE: SentenceData = {
  index: 0,
  text: "你好吗？",
  pinyin: "nǐ hǎo ma?",
  translation: "How are you?",
  words: [{ glyph: "你" }, { glyph: "好" }, { glyph: "吗" }, { glyph: "？" }],
};

function renderSentence(overrides: Partial<Parameters<typeof SentenceDisplay>[0]> = {}) {
  const onWordOpen = vi.fn();
  render(
    <SentenceDisplay
      sentence={SENTENCE}
      isActive={false}
      showPinyin={false}
      showMeaning={false}
      onWordOpen={onWordOpen}
      {...overrides}
    />,
  );
  return { onWordOpen };
}

describe("SentenceDisplay", () => {
  it("renders every word as a button, and punctuation as plain text", () => {
    renderSentence();

    expect(screen.getByRole("button", { name: "你" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "好" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "吗" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "？" })).not.toBeInTheDocument();
    expect(screen.getByText("？")).toBeInTheDocument();
  });

  it("opens the word sheet with the tapped glyph", () => {
    const { onWordOpen } = renderSentence();

    fireEvent.click(screen.getByRole("button", { name: "好" }));

    expect(onWordOpen).toHaveBeenCalledWith("好", expect.any(Object));
  });

  it("shows the sentence pinyin only when Show pinyin is on", () => {
    const { unmount } = render(
      <SentenceDisplay
        sentence={SENTENCE}
        isActive={false}
        showPinyin={false}
        showMeaning={false}
        onWordOpen={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    unmount();

    renderSentence({ showPinyin: true });
    expect(screen.getByLabelText("Pinyin")).toHaveTextContent("nǐ hǎo ma?");
  });

  it("shows the translation only when Show meaning is on", () => {
    const { unmount } = render(
      <SentenceDisplay
        sentence={SENTENCE}
        isActive={false}
        showPinyin={false}
        showMeaning={false}
        onWordOpen={vi.fn()}
      />,
    );
    expect(screen.queryByText("How are you?")).not.toBeInTheDocument();
    unmount();

    renderSentence({ showMeaning: true });
    expect(screen.getByText("How are you?")).toBeInTheDocument();
  });

  it("shows no translation line when the sentence has none", () => {
    renderSentence({ showMeaning: true, sentence: { ...SENTENCE, translation: null } });
    expect(screen.queryByText("How are you?")).not.toBeInTheDocument();
  });

  it("marks the active sentence for the audio highlight", () => {
    const { unmount } = render(
      <SentenceDisplay
        sentence={SENTENCE}
        isActive
        showPinyin={false}
        showMeaning={false}
        onWordOpen={vi.fn()}
      />,
    );
    const container = document.querySelector("[data-sentence-index='0']");
    expect(container).toHaveClass("sentence-display--active");
    expect(container).toHaveAttribute("aria-current", "step");
    unmount();

    renderSentence({ isActive: false });
    expect(document.querySelector("[data-sentence-index='0']")).not.toHaveClass(
      "sentence-display--active",
    );
  });
});
