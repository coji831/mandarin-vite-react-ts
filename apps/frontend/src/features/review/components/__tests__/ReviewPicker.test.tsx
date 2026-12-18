/**
 * @file features/review/components/__tests__/ReviewPicker.test.tsx
 * @description Epic 35 / Story 35-3 (AC3) — every picker card emits a canonical
 * `SRS_ITEM_TYPES` queue value (never a legacy alias), and a canonical preset
 * pre-selects the matching card. Labels/copy are unchanged.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SRS_ITEM_TYPES } from "@mandarin/shared-constants";
import { ReviewPicker } from "../ReviewPicker";

vi.mock("../../hooks/useReviewSources", async () => {
  const { useState } = await import("react");
  return {
    useReviewSources: (initialType?: string) => {
      const [selectedType, setSelectedType] = useState(initialType ?? "pinyin-syllable");
      const [selectedSource, setSelectedSource] = useState("due");
      return {
        sourceCounts: { due: 4, recent: 2, all: -1 },
        checking: false,
        selectedType,
        setSelectedType,
        selectedSource,
        setSelectedSource,
      };
    },
  };
});

/** [card label, canonical `?type=` value] */
const CARD_CASES: Array<[string, string]> = [
  ["Pinyin", "pinyin-syllable"],
  ["Tones", "tone-syllable"],
  ["Radicals", "radical"],
  ["Char→Radical", "character-radical"],
];

describe("ReviewPicker — canonical queue values (Story 35-3)", () => {
  it.each(CARD_CASES)(
    "choosing %s sends the canonical SRS item type %s",
    async (label, canonical) => {
      const user = userEvent.setup();
      const onStart = vi.fn();
      render(<ReviewPicker onStart={onStart} />);

      await user.click(screen.getByText(label).closest("button")!);
      await user.click(screen.getByRole("button", { name: "Start Review" }));

      expect(SRS_ITEM_TYPES).toContain(canonical);
      expect(onStart).toHaveBeenCalledWith("due", canonical);
    },
  );

  it("never emits a legacy alias for any card", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    render(<ReviewPicker onStart={onStart} />);

    for (const [label] of CARD_CASES) {
      await user.click(screen.getByText(label).closest("button")!);
      await user.click(screen.getByRole("button", { name: "Start Review" }));
    }

    const emitted = onStart.mock.calls.map(([, type]) => type);
    expect(emitted).toEqual(CARD_CASES.map(([, canonical]) => canonical));
    expect(emitted.every((type) => SRS_ITEM_TYPES.includes(type))).toBe(true);
  });

  it("pre-selects a canonical preset type and sends it on start", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    render(<ReviewPicker presetType="character-radical" onStart={onStart} />);

    await user.click(screen.getByRole("button", { name: "Start Review" }));

    expect(onStart).toHaveBeenCalledWith("due", "character-radical");
  });
});
