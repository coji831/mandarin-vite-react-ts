/**
 * @file features/session/components/__tests__/RunSteps.test.tsx
 * @description Pins the stubs on the run's step bodies (Epic 51 / Story 51-6): "Play slowly" plays the character at
 *   normal speed (stub: replaced by epic 54), and "Show meaning" reveals the sentence pinyin (stub: replaced by epic 54).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReviewItem } from "../../../review/types";

const mocks = vi.hoisted(() => ({ play: vi.fn() }));

vi.mock("shared/hooks", () => ({
  useAudioItemPlayback: () => ({ play: mocks.play, isLoading: false }),
}));
vi.mock("../../../readers", () => ({
  SentenceDisplay: () => null,
}));

import { MissBody, ReadBody } from "../RunSteps";

const item: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "word-ni",
  front: "nǐ",
  back: "you",
  plainPinyin: "ni",
  correctTone: 3,
  character: "你",
};

describe("run step stubs (epic 54 replaces them)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Play slowly plays the character through the normal playback path", () => {
    render(<MissBody item={item} saved={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Play slowly" }));

    expect(mocks.play).toHaveBeenCalledWith("你", { textIsChinese: true });
  });

  it("Show meaning reveals the sentence pinyin", () => {
    render(
      <ReadBody
        passage={{
          title: "Tea",
          knownWordRatio: 0.96,
          sentence: { index: 0, text: "你好", pinyin: "nǐ hǎo", words: [] },
        }}
        rated={null}
      />,
    );

    expect(screen.queryByText("nǐ hǎo")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show meaning" }));
    expect(screen.getByText("nǐ hǎo")).toBeTruthy();
  });
});
