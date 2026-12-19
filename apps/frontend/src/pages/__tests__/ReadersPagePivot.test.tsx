/**
 * @file pages/__tests__/ReadersPagePivot.test.tsx
 * @description Page wiring for the reader pivot preview (Epic 40 / Story 40-6). The preview
 * shows once when eligible and unacknowledged; confirm acknowledges and reloads the passage;
 * dismiss hides it for this view only; a guest never sees it.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders } from "src/test-utils";
import { ReadersPage } from "../learn/readers/ReadersPage";

vi.mock("features/readers/hooks/usePassages", () => ({
  usePassages: vi.fn(() => ({
    passages: [],
    isLoading: false,
    hasError: false,
    isEmpty: true,
    retry: vi.fn(),
  })),
}));

vi.mock("features/readers/hooks/useGeneratePassage", () => ({
  useGeneratePassage: vi.fn(() => ({
    isGenerating: false,
    generatedId: null,
    hasError: false,
    generate: vi.fn(),
    reset: vi.fn(),
  })),
}));

vi.mock("features/readers/hooks/usePassageDetail", () => ({
  usePassageDetail: vi.fn(),
}));

vi.mock("features/readers/hooks/usePivotStatus", () => ({
  usePivotStatus: vi.fn(),
}));

// The sentence list is not under test here: the page wiring is.
vi.mock("features/readers/components/ReadingView", () => ({
  ReadingView: () => <div data-testid="reading-view" />,
}));

import { usePassageDetail, usePivotStatus } from "features/readers";

const PASSAGE = {
  passage: {
    id: "p1",
    title: "Test passage",
    hskLevel: 2,
    sentences: [],
  },
  isLoading: false,
  hasError: false,
  retry: vi.fn(),
};

const PIVOT_BASE = {
  state: "ready" as const,
  pivoted: false,
  needsPreview: true,
  acknowledging: false,
  acknowledge: vi.fn(),
  retry: vi.fn(),
};

function renderReadingRoute(authenticated = true) {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/readers/:passageId" element={<ReadersPage />} />
    </Routes>,
    { route: "/learn/readers/p1", auth: { isAuthenticated: authenticated } },
  );
}

describe("ReadersPage pivot preview (Epic 40 / Story 40-6)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePassageDetail).mockReturnValue(PASSAGE);
  });

  it("offers the clean-hanzi preview when eligible and not acknowledged", () => {
    vi.mocked(usePivotStatus).mockReturnValue({ ...PIVOT_BASE });

    renderReadingRoute();

    expect(screen.getByText("Try clean hànzi mode")).toBeInTheDocument();
  });

  it("dismiss hides the preview for this view and writes nothing to the server", async () => {
    const acknowledge = vi.fn();
    vi.mocked(usePivotStatus).mockReturnValue({ ...PIVOT_BASE, acknowledge });

    renderReadingRoute();
    await userEvent.click(screen.getByRole("button", { name: "Not yet" }));

    expect(screen.queryByText("Try clean hànzi mode")).not.toBeInTheDocument();
    expect(acknowledge).not.toHaveBeenCalled();
  });

  it("confirm acknowledges, then reloads the passage so its mode is the server's", async () => {
    const acknowledge = vi.fn().mockResolvedValue(true);
    const retry = vi.fn();
    vi.mocked(usePassageDetail).mockReturnValue({ ...PASSAGE, retry });
    vi.mocked(usePivotStatus).mockReturnValue({ ...PIVOT_BASE, acknowledge });

    renderReadingRoute();
    await userEvent.click(screen.getByRole("button", { name: "Switch to clean hànzi" }));

    expect(acknowledge).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("a failed confirm does not reload the passage", async () => {
    const acknowledge = vi.fn().mockResolvedValue(false);
    const retry = vi.fn();
    vi.mocked(usePassageDetail).mockReturnValue({ ...PASSAGE, retry });
    vi.mocked(usePivotStatus).mockReturnValue({ ...PIVOT_BASE, acknowledge });

    renderReadingRoute();
    await userEvent.click(screen.getByRole("button", { name: "Switch to clean hànzi" }));

    expect(acknowledge).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
  });

  it("shows no preview while the status is loading (pre-pivot)", () => {
    vi.mocked(usePivotStatus).mockReturnValue({
      ...PIVOT_BASE,
      state: "loading",
      needsPreview: false,
    });

    renderReadingRoute();

    expect(screen.queryByText("Try clean hànzi mode")).not.toBeInTheDocument();
    expect(screen.getByTestId("reading-view")).toBeInTheDocument();
  });

  it("a status error shows a retry and keeps the reader rendered pre-pivot", async () => {
    const retry = vi.fn();
    vi.mocked(usePivotStatus).mockReturnValue({
      ...PIVOT_BASE,
      state: "error",
      needsPreview: false,
      retry,
    });

    renderReadingRoute();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("reading-view")).toBeInTheDocument();
  });
});
