/**
 * @file components/ReadingView/__tests__/ReadingView.test.tsx
 * @description Tests for ReadingView component
 * Story 21.4: Reading UI + LexicalHub Phase 1
 * VisFix W6b: Completion state tests — resets readingStore between tests.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReadingView } from "../ReadingView";
import type { PassageDetail } from "../ReadingView";
import { SentenceDisplay } from "../SentenceDisplay";
import { useReadingStore } from "../../stores";
import type { ReaderMode } from "../../types/api";

const SAMPLE_PASSAGE: PassageDetail = {
  id: "p1",
  title: "Test Passage",
  hskLevel: 2,
  sentences: [
    { index: 0, text: "你好。", pinyin: "nǐ hǎo.", words: [] },
    { index: 1, text: "再见。", pinyin: "zài jiàn.", words: [] },
  ],
};

// LAST_SENTENCE_INDEX — SAMPLE_PASSAGE has 2 sentences (indices 0 and 1).
const LAST_SENTENCE_INDEX = SAMPLE_PASSAGE.sentences.length - 1;

describe("ReadingView", () => {
  const onBack = vi.fn();
  const onRetry = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Reset the shared store so tests are deterministic (completion tests
    // advance currentSentence; restoreSession no-ops when unauthenticated).
    useReadingStore.setState({
      currentSentence: 0,
      isAuthenticated: false,
      completedPassages: new Set<string>(),
    });
  });

  it("renders passage title", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );
    expect(screen.getByText("Test Passage")).toBeInTheDocument();
  });

  it("shows the pinned 0% Handwriting badge only when the parent asks (Story 40-7)", () => {
    const { unmount } = render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
        showHandwritingBadge
      >
        <div>content</div>
      </ReadingView>,
    );
    expect(screen.getByText("0% Handwriting")).toBeInTheDocument();
    unmount();

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );
    expect(screen.queryByText("0% Handwriting")).not.toBeInTheDocument();
  });

  it("renders HSK badge", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );
    expect(screen.getByText("HSK 2")).toBeInTheDocument();
  });

  it("states the passage's real size when the payload carries it", () => {
    render(
      <ReadingView
        passage={{ ...SAMPLE_PASSAGE, wordCount: 15 }}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );
    // The header may quote the number the library card prints — never a
    // known-word percentage (that stored ratio is not a measurement).
    expect(screen.getByText("HSK 2 · 15 words")).toBeInTheDocument();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("omits the size when the payload does not carry it", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );
    expect(screen.getByText("HSK 2")).toBeInTheDocument();
    expect(screen.queryByText(/words/)).toBeNull();
  });

  it("renders children content", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>Sentence content here</div>
      </ReadingView>,
    );
    expect(screen.getByText("Sentence content here")).toBeInTheDocument();
  });

  it("calls onBack when back button clicked", async () => {
    const onBack = vi.fn();
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    await userEvent.click(screen.getByLabelText("Leave this passage"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders loading skeleton when isLoading", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={true}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    expect(screen.getByLabelText("Loading passage")).toBeInTheDocument();
    expect(screen.queryByText("Test Passage")).not.toBeInTheDocument();
  });

  it("renders error screen when hasError", () => {
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={true}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    // The reading route owns the page's single <h1>; the error frame repeats the
    // title visually, so query the heading and the message separately.
    expect(
      screen.getByRole("heading", { level: 1, name: "Unable to load passage" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Failed to load this passage/)).toBeInTheDocument();
  });

  it("calls onRetry from error screen", async () => {
    const onRetry = vi.fn();
    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={true}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    await userEvent.click(screen.getByText("Try Again"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  // ── VisFix W6b: Completion state ────────────────────────────────────────

  it("does not show completion before the last sentence", () => {
    useReadingStore.setState({ currentSentence: 0 });

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    expect(screen.queryByLabelText("Passage complete")).not.toBeInTheDocument();
  });

  it("renders the completion state at the last sentence", () => {
    useReadingStore.setState({ currentSentence: LAST_SENTENCE_INDEX });

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    const completionBlock = screen.getByLabelText("Passage complete");
    expect(completionBlock).toBeInTheDocument();
    expect(screen.getByText(/You finished reading/)).toBeInTheDocument();
    expect(completionBlock).toHaveTextContent(SAMPLE_PASSAGE.title);
    // §2: the completion CTA is the accomplishment — not the exit.
    expect(screen.getByRole("button", { name: "Finish reading" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Back to library/i })).toBeNull();
  });

  it("offers Next passage and Back to library only AFTER finishing", async () => {
    const onFinish = vi.fn();
    const onNextPassage = vi.fn();
    useReadingStore.setState({ currentSentence: LAST_SENTENCE_INDEX });

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
        onFinish={onFinish}
        onNextPassage={onNextPassage}
        nextPassageTitle="我的朋友"
      >
        <div>content</div>
      </ReadingView>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Finish reading" }));
    expect(onFinish).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("button", { name: /Next passage/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to library" })).toBeInTheDocument();
  });

  it("fires onComplete when the final sentence is reached", () => {
    const onComplete = vi.fn();
    useReadingStore.setState({ currentSentence: LAST_SENTENCE_INDEX });

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
        onComplete={onComplete}
      >
        <div>content</div>
      </ReadingView>,
    );

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("back to library returns from the completion state", async () => {
    const onBack = vi.fn();
    useReadingStore.setState({ currentSentence: LAST_SENTENCE_INDEX });

    render(
      <ReadingView
        passage={SAMPLE_PASSAGE}
        onBack={onBack}
        isLoading={false}
        hasError={false}
        onRetry={onRetry}
      >
        <div>content</div>
      </ReadingView>,
    );

    // The header's back control is the exit at any point in the passage.
    await userEvent.click(screen.getByRole("button", { name: "Leave this passage" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

/** Builds a passage with one token per sentence, in the given render mode. */
function modePassage(mode: ReaderMode | undefined): PassageDetail {
  return {
    id: "p-mode",
    title: "Mode Passage",
    hskLevel: 2,
    mode,
    sentences: [
      {
        index: 0,
        text: "你好。",
        pinyin: mode === "clean_hanzi" ? undefined : "nǐ hǎo.",
        words: [
          {
            glyph: "你",
            isKnown: true,
            hskLevel: 1,
            pinyin: mode === "clean_hanzi" ? undefined : "nǐ",
            pillEligible: mode === "rolling_preview",
            pillRank: mode === "rolling_preview" ? 0 : null,
          },
          { glyph: "好", isKnown: false, hskLevel: 1 },
        ],
      },
    ],
  };
}

function renderMode(mode: ReaderMode | undefined) {
  const passage = modePassage(mode);
  return render(
    <ReadingView
      passage={passage}
      onBack={vi.fn()}
      isLoading={false}
      hasError={false}
      onRetry={vi.fn()}
    >
      {passage.sentences.map((sentence) => (
        <SentenceDisplay
          key={sentence.index}
          sentence={sentence}
          onPopoverOpen={vi.fn()}
          mode={mode ?? null}
        />
      ))}
    </ReadingView>,
  );
}

describe("ReadingView pinyin toggle (Story 39-4)", () => {
  beforeEach(() => {
    useReadingStore.setState({ pinyinVisible: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<ReaderMode>(["pinyin_assisted", "rolling_preview"])(
    "offers a Show pinyin switch, default on, in %s",
    (mode) => {
      renderMode(mode);
      const toggle = screen.getByRole("switch", { name: "Show pinyin" });
      expect(toggle).toBeChecked();
    },
  );

  it("hides the toggle (not disabled) in clean_hanzi", () => {
    renderMode("clean_hanzi");
    expect(screen.queryByRole("switch", { name: "Show pinyin" })).not.toBeInTheDocument();
  });

  it("hides the toggle when the mode is missing (fail closed)", () => {
    renderMode(undefined);
    expect(screen.queryByRole("switch", { name: "Show pinyin" })).not.toBeInTheDocument();
  });

  it("toggling hides only the transcript; the pill stays in rolling_preview", async () => {
    const { container } = renderMode("rolling_preview");
    expect(screen.getByLabelText("Pinyin")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("switch", { name: "Show pinyin" }));

    expect(useReadingStore.getState().pinyinVisible).toBe(false);
    expect(screen.queryByLabelText("Pinyin")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".sentence-word__pill")).toHaveLength(1);
    expect(screen.getByRole("switch", { name: "Show pinyin" })).not.toBeChecked();
  });

  it("does not write the toggle to localStorage", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderMode("pinyin_assisted");

    await userEvent.click(screen.getByRole("switch", { name: "Show pinyin" }));

    // Only the coachmark slice is persisted (Story 39-5); the toggle never reaches storage.
    for (const [key, value] of setItem.mock.calls) {
      expect(key).toBe("pinyinpal.reader.coachmark");
      expect(String(value)).not.toContain("pinyinVisible");
    }
  });

  it("renders no ruby or rt in any mode", () => {
    const { container, unmount } = renderMode("pinyin_assisted");
    expect(container.querySelector("ruby, rt")).toBeNull();
    unmount();
    const rolling = renderMode("rolling_preview");
    expect(rolling.container.querySelector("ruby, rt")).toBeNull();
    rolling.unmount();
    const clean = renderMode("clean_hanzi");
    expect(clean.container.querySelector("ruby, rt")).toBeNull();
  });

  it("shows the spine Empty state for a passage with no sentences", () => {
    render(
      <ReadingView
        passage={{
          id: "p-empty",
          title: "Empty Passage",
          hskLevel: 1,
          mode: "pinyin_assisted",
          sentences: [],
        }}
        onBack={vi.fn()}
        isLoading={false}
        hasError={false}
        onRetry={vi.fn()}
      >
        <div>should not render</div>
      </ReadingView>,
    );
    expect(screen.getByText("This passage has no sentences yet")).toBeInTheDocument();
    expect(screen.queryByText("should not render")).not.toBeInTheDocument();
  });
});
