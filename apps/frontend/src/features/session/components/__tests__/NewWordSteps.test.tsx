/**
 * @file features/session/components/__tests__/NewWordSteps.test.tsx
 * @description Pins the new-word screens (Epic 51 / Story 51-8): `session-new` shows the word large with no count, and
 *   `session-new-answer` shows the gloss, a disabled "Report" (stub: epic 57), the "Read" heading and Again, Good, Easy.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReviewItem } from "../../../review/types";
import { NewAnswerBody, NewWordBody } from "../NewWordSteps";

const word: ReviewItem = {
  id: "w3",
  itemType: "word",
  itemId: "word-pengyou",
  front: "péngyou",
  back: "friend",
  character: "朋友",
  plainPinyin: "pengyou",
  correctTone: 2,
  meaning: "friend",
  studyCount: 0,
};

describe("NewWordBody (session-new)", () => {
  it("shows the label and the character large, with no HSK count yet", () => {
    render(<NewWordBody item={word} />);

    expect(screen.getByText("New word")).toBeTruthy();
    expect(screen.getByText("朋友")).toBeTruthy();
    // stub: the "N left at HSK 1" count is not drawn until the HSK count source exists (epic 55).
    expect(screen.queryByText(/left at HSK 1/)).toBeNull();
  });
});

describe("NewAnswerBody (session-new-answer)", () => {
  it("shows the gloss, the Read heading and the three ratings", () => {
    const onRate = vi.fn();
    render(<NewAnswerBody item={word} onRate={onRate} />);

    expect(screen.getByText(/friend/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Read" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Again" }));
    fireEvent.click(screen.getByRole("button", { name: "Good" }));
    fireEvent.click(screen.getByRole("button", { name: "Easy" }));
    expect(onRate.mock.calls).toEqual([["again"], ["good"], ["easy"]]);
  });

  it("draws Report disabled, a stub replaced by epic 57", () => {
    render(<NewAnswerBody item={word} onRate={vi.fn()} />);

    const report = screen.getByRole("button", { name: "Report" });
    expect((report as HTMLButtonElement).disabled).toBe(true);
  });
});
