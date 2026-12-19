/**
 * @file components/SentenceDisplay/__tests__/SentenceDisplay.test.tsx
 * @description Tests for SentenceDisplay component
 * Phase 2: Audio props removed — reads audioStore directly.
 * Phase D1: Reads the SHARED presentational audio store; the per-sentence 🔊
 *   button invokes the `onPlay(index)` prop (parent routes `play(index, "single")`
 *   through the shared AudioManager) — no store signal fields anymore.
 * VisFix: Container is no longer a button — per-sentence play button drives audio;
 *   word taps only open the popover (never trigger audio).
 */

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SentenceDisplay } from "../SentenceDisplay";
import { useAudioStore } from "shared/store";
import { useReadingStore } from "../../stores";
import type { SentenceData } from "../SentenceDisplay";
import type { ReaderMode } from "../../types/api";
import sentenceCss from "../SentenceDisplay.css?raw";

const SAMPLE_SENTENCE: SentenceData = {
  index: 0,
  text: "你好。",
  pinyin: "nǐ hǎo.",
  words: [
    { glyph: "你", isKnown: true, hskLevel: 1, pinyin: "nǐ" },
    { glyph: "好", isKnown: false, hskLevel: 1, pinyin: "hǎo" },
    { glyph: "。", isKnown: true },
  ],
};

describe("SentenceDisplay", () => {
  const onPopoverOpen = vi.fn();
  const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;

  const defaultProps = {
    onPopoverOpen,
    mode: "pinyin_assisted" as ReaderMode,
  };

  beforeEach(() => {
    useAudioStore.setState(useAudioStore.getInitialState());
    useReadingStore.setState({ pinyinVisible: true });
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = originalGetBoundingClientRect;
  });

  it("renders Chinese text as individual word elements", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    expect(screen.getByText("你")).toBeInTheDocument();
    expect(screen.getByText("好")).toBeInTheDocument();
    expect(screen.getByText("。")).toBeInTheDocument();
  });

  it("renders pinyin", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    expect(screen.getByText("nǐ hǎo.")).toBeInTheDocument();
  });

  it("marks known words with known class", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    const knownWord = screen.getByText("你");
    expect(knownWord.className).toContain("sentence-word--known");
  });

  it("marks unknown words as clickable", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    const unknownWord = screen.getByText("好");
    expect(unknownWord.className).toContain("sentence-word--unknown");
  });

  it("opens popover on tapping unknown word", async () => {
    const onPopoverOpen = vi.fn();
    render(
      <SentenceDisplay
        sentence={SAMPLE_SENTENCE}
        {...defaultProps}
        onPopoverOpen={onPopoverOpen}
      />,
    );

    const mockRect = {
      left: 100,
      bottom: 200,
      top: 150,
      right: 150,
      width: 50,
      height: 50,
    } as DOMRect;
    Element.prototype.getBoundingClientRect = vi.fn(() => mockRect);

    await userEvent.click(screen.getByText("好"));

    expect(onPopoverOpen).toHaveBeenCalledWith("好", expect.any(Object));
  });

  it("renders a per-sentence play button with aria label", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    expect(screen.getByRole("button", { name: "Play sentence 1" })).toBeInTheDocument();
    // Sentence container is no longer a button — word taps must not trigger audio
    expect(screen.queryByRole("button", { name: "Sentence 1" })).not.toBeInTheDocument();
  });

  it("renders punctuation as plain text", () => {
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    const punct = screen.getByText("。");
    expect(punct.className).toContain("sentence-word--punct");
  });

  it("applies active class when sentence matches audioStore currentIndex", () => {
    useAudioStore.setState({ currentIndex: 0 });
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    const container = document.querySelector(".sentence-display");
    expect(container?.className).toContain("sentence-display--active");
  });

  it("does not apply active class when currentIndex differs", () => {
    useAudioStore.setState({ currentIndex: 1 });
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);
    const container = document.querySelector(".sentence-display");
    expect(container?.className).not.toContain("sentence-display--active");
  });

  it("calls onPlay with the sentence index when the play button is clicked", async () => {
    const onPlay = vi.fn();
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} onPlay={onPlay} />);

    await userEvent.click(screen.getByRole("button", { name: "Play sentence 1" }));

    expect(onPlay).toHaveBeenCalledWith(0);
  });

  it("does not trigger audio when tapping an unknown word (popover only)", async () => {
    const onPlay = vi.fn();
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} onPlay={onPlay} />);

    await userEvent.click(screen.getByText("好"));

    expect(onPlay).not.toHaveBeenCalled();
  });

  it("reflects active playing state on the audio button", () => {
    useAudioStore.setState({ currentIndex: 0, status: "playing" });
    render(<SentenceDisplay sentence={SAMPLE_SENTENCE} {...defaultProps} />);

    const playButton = screen.getByRole("button", { name: "Replay sentence 1" });
    expect(playButton).toBeInTheDocument();
    expect(playButton.className).toContain("control-active");
  });
});

/** Three-mode fixture: two pillEligible tokens (one unknown, one known), one not. */
const MODE_SENTENCE: SentenceData = {
  index: 0,
  text: "你好吗。",
  pinyin: "nǐ hǎo ma.",
  words: [
    { glyph: "你", isKnown: true, hskLevel: 1, pinyin: "nǐ", pillEligible: true, pillRank: 0 },
    {
      glyph: "好",
      isKnown: false,
      hskLevel: 1,
      pinyin: "hǎo",
      pillEligible: false,
      pillRank: null,
    },
    { glyph: "吗", isKnown: true, hskLevel: 1, pinyin: "ma", pillEligible: true, pillRank: 1 },
    { glyph: "。", isKnown: true },
  ],
};

/** The same passage as the server serves it in clean_hanzi: no pinyin keys at all. */
const CLEAN_SENTENCE: SentenceData = {
  index: 0,
  text: "你好吗。",
  words: [
    { glyph: "你", isKnown: true, hskLevel: 1 },
    { glyph: "好", isKnown: false, hskLevel: 1 },
    { glyph: "吗", isKnown: true, hskLevel: 1 },
    { glyph: "。", isKnown: true },
  ],
};

describe("SentenceDisplay render modes (Story 39-4)", () => {
  beforeEach(() => {
    useAudioStore.setState(useAudioStore.getInitialState());
    useReadingStore.setState({ pinyinVisible: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<ReaderMode>(["pinyin_assisted", "rolling_preview", "clean_hanzi"])(
    "never renders ruby or rt in %s",
    (mode) => {
      const { container } = render(
        <SentenceDisplay
          sentence={mode === "clean_hanzi" ? CLEAN_SENTENCE : MODE_SENTENCE}
          onPopoverOpen={vi.fn()}
          mode={mode}
        />,
      );
      expect(container.querySelector("ruby")).toBeNull();
      expect(container.querySelector("rt")).toBeNull();
    },
  );

  it("shows the pinyin transcript in pinyin_assisted and rolling_preview", () => {
    const { rerender } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="pinyin_assisted" />,
    );
    expect(screen.getByLabelText("Pinyin")).toHaveTextContent("nǐ hǎo ma.");

    rerender(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="rolling_preview" />,
    );
    expect(screen.getByLabelText("Pinyin")).toHaveTextContent("nǐ hǎo ma.");
  });

  it("clean_hanzi has no pinyin transcript and no pill in the DOM, even when the payload carries pinyin", () => {
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="clean_hanzi" />,
    );
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    expect(container.querySelector(".sentence-display__pinyin")).toBeNull();
    expect(container.querySelector(".sentence-word__pill")).toBeNull();
  });

  it("clean_hanzi payload without pinyin keys renders no transcript line", () => {
    const { container } = render(
      <SentenceDisplay sentence={CLEAN_SENTENCE} onPopoverOpen={vi.fn()} mode="clean_hanzi" />,
    );
    expect(container.querySelector(".sentence-display__pinyin")).toBeNull();
    expect(container.querySelector(".sentence-word__pill")).toBeNull();
  });

  it("rolling_preview renders pills on exactly the pillEligible tokens", () => {
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="rolling_preview" />,
    );
    const pills = Array.from(container.querySelectorAll(".sentence-word__pill")).map(
      (el) => el.textContent,
    );
    const eligibleGlyphPinyin = MODE_SENTENCE.words
      .filter((w) => w.pillEligible === true && w.pinyin)
      .map((w) => w.pinyin);
    expect(pills).toEqual(eligibleGlyphPinyin);
    // Each pill sits after its own token, not above it: the token is the previous sibling.
    const pillEls = Array.from(container.querySelectorAll(".sentence-word__pill"));
    for (const pill of pillEls) {
      expect(pill.previousElementSibling?.classList.contains("sentence-word")).toBe(true);
    }
  });

  it("pinyin_assisted renders no pills even when tokens are pillEligible", () => {
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="pinyin_assisted" />,
    );
    expect(container.querySelector(".sentence-word__pill")).toBeNull();
  });

  it("fails closed on a null mode: no transcript and no pills", () => {
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode={null} />,
    );
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    expect(container.querySelector(".sentence-word__pill")).toBeNull();
  });

  it("fails closed when the mode prop is omitted", () => {
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} />,
    );
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    expect(container.querySelector(".sentence-word__pill")).toBeNull();
  });

  it("hides only the transcript when the session toggle is off; pills stay", () => {
    useReadingStore.setState({ pinyinVisible: false });
    const { container } = render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="rolling_preview" />,
    );
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".sentence-word__pill")).toHaveLength(2);
  });

  it("never writes the pinyin toggle to localStorage", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    useReadingStore.getState().setPinyinVisible(false);
    render(
      <SentenceDisplay sentence={MODE_SENTENCE} onPopoverOpen={vi.fn()} mode="rolling_preview" />,
    );
    // Only the coachmark slice is persisted (Story 39-5); the toggle never reaches storage.
    for (const [key, value] of setItem.mock.calls) {
      expect(key).toBe("pinyinpal.reader.coachmark");
      expect(String(value)).not.toContain("pinyinVisible");
    }
  });
});

describe("single-hanzi tap target (UI-FIX-05, Story 39-5)", () => {
  const SINGLE_TOKENS: SentenceData = {
    index: 0,
    text: "好喜欢",
    words: [
      { glyph: "好", isKnown: false },
      { glyph: "喜欢", isKnown: false },
    ],
  };

  it("marks only single-hanzi tokens with the tap-target class", () => {
    render(<SentenceDisplay sentence={SINGLE_TOKENS} onPopoverOpen={vi.fn()} mode="clean_hanzi" />);

    expect(screen.getByRole("button", { name: /好 — tap for word details/ })).toHaveClass(
      "sentence-word--single",
    );
    expect(screen.getByRole("button", { name: /喜欢 — tap for word details/ })).not.toHaveClass(
      "sentence-word--single",
    );
  });

  it("applies var(--size-touch) on both axes and var(--space-xs) horizontal padding to the single-hanzi token", () => {
    // The real stylesheet is injected so the assertion reads the applied (cascaded)
    // style on the element, not the source text of the rule.
    const style = document.createElement("style");
    style.textContent = sentenceCss;
    document.head.appendChild(style);

    try {
      render(
        <SentenceDisplay sentence={SINGLE_TOKENS} onPopoverOpen={vi.fn()} mode="clean_hanzi" />,
      );
      const token = screen.getByRole("button", { name: /好 — tap for word details/ });
      const applied = getComputedStyle(token);

      expect(applied.getPropertyValue("min-width")).toBe("var(--size-touch)");
      expect(applied.getPropertyValue("min-height")).toBe("var(--size-touch)");
      expect(applied.getPropertyValue("padding-inline")).toBe("var(--space-xs)");
    } finally {
      style.remove();
    }
  });

  it("applies var(--size-well) on both axes to the per-sentence play button", () => {
    // Reads the cascaded style from the real stylesheet, so a literal px value fails here.
    const style = document.createElement("style");
    style.textContent = sentenceCss;
    document.head.appendChild(style);

    try {
      render(
        <SentenceDisplay sentence={SAMPLE_SENTENCE} onPopoverOpen={vi.fn()} onPlay={vi.fn()} />,
      );
      const playButton = screen.getByRole("button", { name: "Play sentence 1" });
      const applied = getComputedStyle(playButton);

      expect(applied.getPropertyValue("min-width")).toBe("var(--size-well)");
      expect(applied.getPropertyValue("min-height")).toBe("var(--size-well)");
    } finally {
      style.remove();
    }
  });
});
