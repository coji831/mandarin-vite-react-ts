/**
 * @file components/__tests__/ReaderScript.test.tsx
 * @description Reader surfaces in traditional characters (Story 49-4): painted text converts, while
 * the popover glyph handed on (and from it lookup, TTS and hub ids) stays simplified.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScriptStore } from "shared/store";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { PassageCard } from "../PassageCard";
import { SentenceDisplay, type SentenceData } from "../SentenceDisplay";

const SENTENCE: SentenceData = {
  index: 0,
  text: "学习。",
  words: [
    { glyph: "学习", isKnown: false },
    { glyph: "。", isKnown: false },
  ],
};

afterEach(() => {
  useScriptStore.getState().reset();
});

describe("reader script preference", () => {
  it("shows a sentence word in traditional and opens the popover with the simplified glyph", async () => {
    showTraditionalScript();
    const onPopoverOpen = vi.fn();
    render(<SentenceDisplay sentence={SENTENCE} onPopoverOpen={onPopoverOpen} />);

    expect(screen.getByText("學習")).toHaveAttribute("lang", "zh-Hant");
    await userEvent.click(screen.getByRole("button", { name: "學習 — tap for word details" }));

    expect(onPopoverOpen).toHaveBeenCalledWith("学习", expect.anything());
  });

  it("shows a passage title in traditional, and unchanged when simplified", () => {
    const { rerender } = render(<PassageCard title="学习" hskLevel={1} onClick={() => {}} />);
    expect(screen.getByRole("heading", { name: "学习" })).not.toHaveAttribute("lang");

    showTraditionalScript();
    rerender(<PassageCard title="学习" hskLevel={2} onClick={() => {}} />);

    expect(screen.getByRole("heading", { name: "學習" })).toHaveAttribute("lang", "zh-Hant");
  });
});
