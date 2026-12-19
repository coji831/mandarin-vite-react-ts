/**
 * @file ReviewCardResultRatings.test.tsx
 * @description Offline audio-first session: rating controls disabled (Epic 38 / Story 38-7).
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReviewCardResult } from "../ReviewCardResult";
import type { ReviewItem } from "../../types";

const ITEM: ReviewItem = {
  id: "w1",
  itemType: "word",
  itemId: "w1",
  front: "爱",
  back: "ài",
  plainPinyin: "ai",
};

describe("ReviewCardResult ratings", () => {
  it("rates when online", async () => {
    const onRate = vi.fn();
    render(
      <ReviewCardResult item={ITEM} pinyinCorrect={false} toneCorrect={false} onRate={onRate} />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Good/ }));
    expect(onRate).toHaveBeenCalledWith("good");
  });

  it("disables every rating when ratingsDisabled", () => {
    render(
      <ReviewCardResult
        item={ITEM}
        pinyinCorrect={false}
        toneCorrect={false}
        onRate={() => {}}
        ratingsDisabled
      />,
    );
    for (const name of [/Again/, /Good/, /Easy/]) {
      expect(screen.getByRole("button", { name })).toBeDisabled();
    }
  });
});
