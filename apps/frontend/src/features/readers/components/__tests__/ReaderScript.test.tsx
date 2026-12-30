/**
 * @file components/__tests__/ReaderScript.test.tsx
 * @description Reader surfaces in traditional characters (Story 49-4): painted text converts, while
 * the word handed to the sheet (and from it lookup, TTS and hub ids) stays simplified.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScriptStore } from "shared/store";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { SentenceDisplay, type SentenceData } from "../SentenceDisplay";

const SENTENCE: SentenceData = {
  index: 0,
  text: "学习。",
  words: [{ glyph: "学习" }, { glyph: "。" }],
};

afterEach(() => {
  useScriptStore.getState().reset();
});

describe("reader script preference", () => {
  it("shows a sentence word in traditional and opens the sheet with the simplified glyph", async () => {
    showTraditionalScript();
    const onWordOpen = vi.fn();
    render(
      <SentenceDisplay
        sentence={SENTENCE}
        isActive={false}
        showPinyin={false}
        showMeaning={false}
        onWordOpen={onWordOpen}
      />,
    );

    const word = screen.getByRole("button", { name: "學習" });
    await userEvent.click(word);

    expect(onWordOpen).toHaveBeenCalledWith("学习", expect.any(Object));
  });
});
