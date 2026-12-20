/**
 * @file components/__tests__/PivotReadiness.test.tsx
 * @description The readiness diagnostic (Epic 40 / Story 40-7): one sentence from the
 * measured signals, Empty (never 0%) when the ratio is null, loading, error with retry,
 * the last known status when offline, and nothing for a guest.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PivotReadiness } from "../PivotReadiness";
import { formatReadinessSentence } from "../../utils/readinessSentence";
import type { PivotStatusResponse } from "../../types/api";

const mockUsePivotStatus = vi.fn();
const mockAuth = vi.fn();

vi.mock("../../hooks/usePivotStatus", () => ({
  usePivotStatus: (enabled: boolean) => mockUsePivotStatus(enabled),
}));

vi.mock("../../../auth", () => ({
  useAuth: () => mockAuth(),
}));

const NULL_RATIO: PivotStatusResponse = {
  pivoted: false,
  eligible: false,
  acknowledged: false,
  track: "fast_casual",
  masteredSpoken: 12,
  threshold: 300,
  readiness: { dependencyRatio: null, homophoneClusters: 0 },
};

const WITH_DATA: PivotStatusResponse = {
  ...NULL_RATIO,
  readiness: { dependencyRatio: 0.25, homophoneClusters: 2 },
};

function pivotState(overrides: Record<string, unknown>) {
  return {
    state: "ready",
    pivoted: false,
    needsPreview: false,
    acknowledging: false,
    acknowledge: vi.fn(),
    retry: vi.fn(),
    status: null,
    lastKnown: null,
    ...overrides,
  };
}

describe("formatReadinessSentence", () => {
  it("is null when there is no ratio to state", () => {
    expect(formatReadinessSentence(NULL_RATIO)).toBeNull();
  });

  it("names the measured signals in one sentence", () => {
    expect(formatReadinessSentence(WITH_DATA)).toBe(
      "Readiness: Pinyin reveals on 25% of tokens opened and 2 homophone clusters in the last 7 days. Diagnostic only; it does not affect your pivot.",
    );
  });

  it("uses the singular for one cluster", () => {
    const one = { ...WITH_DATA, readiness: { dependencyRatio: 0.5, homophoneClusters: 1 } };
    expect(formatReadinessSentence(one)).toContain("1 homophone cluster in");
  });
});

describe("PivotReadiness", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockReturnValue({ isAuthenticated: true });
  });

  it("renders nothing for a guest (the status is never asked)", () => {
    mockAuth.mockReturnValue({ isAuthenticated: false });
    mockUsePivotStatus.mockReturnValue(pivotState({ state: "idle" }));

    const { container } = render(<PivotReadiness />);

    expect(mockUsePivotStatus).toHaveBeenCalledWith(false);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a Skeleton while loading", () => {
    mockUsePivotStatus.mockReturnValue(pivotState({ state: "loading" }));

    render(<PivotReadiness />);

    expect(screen.getByRole("region", { name: "Pinyin readiness" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("renders the sentence from the data when the ratio is measured", () => {
    mockUsePivotStatus.mockReturnValue(pivotState({ status: WITH_DATA }));

    render(<PivotReadiness />);

    expect(
      screen.getByText(
        "Readiness: Pinyin reveals on 25% of tokens opened and 2 homophone clusters in the last 7 days. Diagnostic only; it does not affect your pivot.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Readiness", { selector: "span" })).toBeInTheDocument();
  });

  it("shows an Empty state, not 0%, when the ratio is null", () => {
    mockUsePivotStatus.mockReturnValue(pivotState({ status: NULL_RATIO }));

    render(<PivotReadiness />);

    expect(screen.getByText("No reveal or IME data yet")).toBeInTheDocument();
    expect(screen.queryByText(/0%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Readiness:/)).not.toBeInTheDocument();
  });

  it("never renders a progress bar (readiness is never a score)", () => {
    mockUsePivotStatus.mockReturnValue(pivotState({ status: WITH_DATA }));

    render(<PivotReadiness />);

    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("shows an error with a retry when no status is known", async () => {
    const retry = vi.fn();
    mockUsePivotStatus.mockReturnValue(pivotState({ state: "error", retry }));

    render(<PivotReadiness />);

    expect(screen.getByText("Readiness is unavailable right now")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  describe("when the status request fails", () => {
    const originalOnLine = Object.getOwnPropertyDescriptor(window.navigator, "onLine");

    function setOnLine(value: boolean) {
      Object.defineProperty(window.navigator, "onLine", { value, configurable: true });
    }

    afterEach(() => {
      if (originalOnLine) Object.defineProperty(window.navigator, "onLine", originalOnLine);
    });

    it("shows the last known status with a neutral notice while the browser is online", () => {
      setOnLine(true);
      mockUsePivotStatus.mockReturnValue(pivotState({ state: "error", lastKnown: WITH_DATA }));

      render(<PivotReadiness />);

      expect(screen.getByText(/Readiness: Pinyin reveals on 25%/)).toBeInTheDocument();
      expect(
        screen.getByText("Could not refresh the status. Showing the last known status."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
    });

    it("says offline only when the browser reports no network", () => {
      setOnLine(false);
      mockUsePivotStatus.mockReturnValue(pivotState({ state: "error", lastKnown: WITH_DATA }));

      render(<PivotReadiness />);

      expect(screen.getByText(/Readiness: Pinyin reveals on 25%/)).toBeInTheDocument();
      expect(
        screen.getByText("You are offline. Showing the last known status."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Could not refresh/)).not.toBeInTheDocument();
    });

    it("shows no notice for a fresh status", () => {
      setOnLine(false);
      mockUsePivotStatus.mockReturnValue(pivotState({ status: WITH_DATA }));

      render(<PivotReadiness />);

      expect(screen.queryByText(/offline/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Could not refresh/)).not.toBeInTheDocument();
    });
  });
});
