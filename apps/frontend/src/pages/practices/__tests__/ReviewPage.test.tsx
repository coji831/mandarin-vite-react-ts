/**
 * @file pages/practices/__tests__/ReviewPage.test.tsx
 * @description Epic 35 / Story 35-3 (AC3) — ReviewPage parses `?type=` as a
 * canonical `SRS_ITEM_TYPES` queue value: canonical values and legacy aliases
 * resolve for both the picker pre-select and the auto-started session, unknown
 * values degrade to no preselection, and starting a session pushes the
 * canonical URL.
 *
 * Epic 35 / Story 35-15 (AC9) — the writing-subset copy renders inside
 * `PageStack` directly beneath the `PageHeader` description and before
 * `ReviewPicker` only when `phaseGate.track === "standard_hsk"` (absent for
 * `fast_casual`, `null`, loading, and guests), and no control matches
 * `/immersion/i`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { WRITING_SUBSET_COPY } from "../../../features/review";
import { ReviewPage } from "../ReviewPage";

type PickerProps = {
  presetType?: string | null;
  onStart: (source: string, type: string) => void;
};

type ViewProps = {
  presetType?: string | null;
  presetSource?: string | null;
};

const { mockUsePhaseGate } = vi.hoisted(() => ({ mockUsePhaseGate: vi.fn() }));

vi.mock("shared/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/hooks")>();
  return {
    ...actual,
    usePhaseGate: () => mockUsePhaseGate(),
  };
});

vi.mock("../../../features/review", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../features/review")>();
  return {
    ...actual,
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
  };
});

function trackGate(track: "standard_hsk" | "fast_casual" | null) {
  mockUsePhaseGate.mockReturnValue({
    phaseGate: { id: "gate-1", currentPhase: 2, track },
    isLoading: false,
  });
}

beforeEach(() => {
  mockUsePhaseGate.mockReturnValue({
    phaseGate: { id: "gate-1", currentPhase: 2, track: null },
    isLoading: false,
  });
});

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

describe("ReviewPage — writing-subset copy (Story 35-15, AC9)", () => {
  it("renders the copy beneath the PageHeader description and before ReviewPicker for standard_hsk", () => {
    trackGate("standard_hsk");
    renderReviewPage("/practices/review");

    const copy = screen.getByText(WRITING_SUBSET_COPY);
    expect(copy).toBeInTheDocument();

    const description = screen.getByText(
      "Type the answer, then rate yourself: Again / Good / Easy.",
    );
    expect(
      description.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const picker = screen.getByTestId("picker-preset");
    expect(copy.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each([
    ["fast_casual", "fast_casual"],
    ["null track", null],
  ] as const)("omits the copy for %s", (_label, track) => {
    trackGate(track);
    renderReviewPage("/practices/review");

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("omits the copy while the phase gate is loading", () => {
    mockUsePhaseGate.mockReturnValue({ phaseGate: null, isLoading: true });
    renderReviewPage("/practices/review");

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("omits the copy for a guest (no track)", () => {
    mockUsePhaseGate.mockReturnValue({
      phaseGate: { id: "guest-gate", currentPhase: 1, isGuest: true },
      isLoading: false,
    });
    renderReviewPage("/practices/review");

    expect(screen.queryByText(WRITING_SUBSET_COPY)).toBeNull();
  });

  it("has no control matching /immersion/i on the entry surface", () => {
    trackGate("standard_hsk");
    const { container } = renderReviewPage("/practices/review");

    expect(screen.queryByRole("button", { name: /immersion/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /immersion/i })).toBeNull();
    expect(container.textContent).not.toMatch(/immersion/i);
  });
});
