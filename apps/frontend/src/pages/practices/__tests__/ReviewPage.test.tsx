/**
 * @file pages/practices/__tests__/ReviewPage.test.tsx
 * @description Epic 35 / Story 35-3 (AC3) — ReviewPage parses `?type=` as a
 * canonical `SRS_ITEM_TYPES` queue value: canonical values and legacy aliases
 * resolve for both the picker pre-select and the auto-started session, unknown
 * values degrade to no preselection, and starting a session pushes the
 * canonical URL.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ReviewPage } from "../ReviewPage";

type PickerProps = {
  presetType?: string | null;
  onStart: (source: string, type: string) => void;
};

type ViewProps = {
  presetType?: string | null;
  presetSource?: string | null;
};

vi.mock("../../../features/review", () => ({
  ReviewView: ({ presetType, presetSource }: ViewProps) => (
    <div data-testid="review-view">{`${presetType}|${presetSource}`}</div>
  ),
  ReviewPicker: ({ presetType, onStart }: PickerProps) => (
    <div>
      <span data-testid="picker-preset">{String(presetType)}</span>
      <button type="button" onClick={() => onStart("due", "character-radical")}>
        start character-radical
      </button>
    </div>
  ),
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderReviewPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <ReviewPage />
      <LocationProbe />
    </MemoryRouter>,
  );
}

describe("ReviewPage — canonical review queue params (Story 35-3)", () => {
  it.each([
    ["character-radical", "character-radical"],
    ["pinyin-syllable", "pinyin-syllable"],
    ["tone-syllable", "tone-syllable"],
    ["radical", "radical"],
    ["word", "word"],
    ["char-radical", "character-radical"],
    ["pinyin", "pinyin-syllable"],
    ["tones", "tone-syllable"],
    ["radicals", "radical"],
  ])("auto-starts the ?type=%s session as %s", (rawType, canonical) => {
    renderReviewPage(`/practices/review?type=${rawType}&filter=due`);

    expect(screen.getByTestId("review-view")).toHaveTextContent(`${canonical}|due`);
  });

  it("pre-selects the canonical type on the picker when only ?type= is present", () => {
    renderReviewPage("/practices/review?type=char-radical");

    expect(screen.getByTestId("picker-preset")).toHaveTextContent("character-radical");
    expect(screen.queryByTestId("review-view")).not.toBeInTheDocument();
  });

  it("degrades an unknown ?type= to no preselection", () => {
    renderReviewPage("/practices/review?type=bogus");

    expect(screen.getByTestId("picker-preset")).toHaveTextContent("null");
  });

  it("navigates to the canonical session URL when a review starts", async () => {
    const user = userEvent.setup();
    renderReviewPage("/practices/review");

    await user.click(screen.getByRole("button", { name: "start character-radical" }));

    expect(screen.getByTestId("location")).toHaveTextContent(
      "/practices/review?type=character-radical&filter=due",
    );
  });
});
