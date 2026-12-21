/**
 * ContentPlanStrip.test.tsx — Epic 44 / Story 44-07. The dashboard strip renders each state from the daily-plan
 * request: populated, loading, empty (cold start), error with retry, offline (no request), hidden for a guest, and the
 * summary-absent card. The auth, online status and the plan service are faked at the module boundary.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ContentDailyPlanSummary } from "@mandarin/shared-types";

let mockAuthenticated = true;
let mockOnline = true;

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: mockAuthenticated, isLoading: false }),
}));

vi.mock("features/audio-first", () => ({
  useOnlineStatus: () => mockOnline,
}));

vi.mock("../../services/contentPlanService", () => ({
  fetchContentDailyPlan: vi.fn(),
}));

import { fetchContentDailyPlan } from "../../services/contentPlanService";
import { ContentPlanStrip } from "../ContentPlanStrip";

const fetchMock = vi.mocked(fetchContentDailyPlan);

const POPULATED: ContentDailyPlanSummary = {
  utcDay: "2026-12-21",
  tasks: [
    { kind: "review_due", count: 4, available: true },
    { kind: "new_words", count: 0, available: false },
    { kind: "made_for_you", count: null, available: true },
  ],
  summaryText: "Review four items, then try a short lesson.",
  nudge: null,
};

const COLD_START: ContentDailyPlanSummary = {
  utcDay: "2026-12-21",
  tasks: [
    { kind: "review_due", count: 0, available: false },
    { kind: "new_words", count: 0, available: false },
    { kind: "made_for_you", count: null, available: false },
  ],
  summaryText: null,
  nudge: null,
};

function renderStrip() {
  return render(
    <MemoryRouter>
      <ContentPlanStrip />
    </MemoryRouter>,
  );
}

describe("ContentPlanStrip", () => {
  beforeEach(() => {
    mockAuthenticated = true;
    mockOnline = true;
    fetchMock.mockReset();
  });

  it("renders nothing for a guest and issues no request", () => {
    mockAuthenticated = false;
    const { container } = renderStrip();
    expect(container.firstChild).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the loading state with text while the plan loads", () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    renderStrip();
    expect(screen.getByRole("status").textContent).toBe("Loading today's plan...");
  });

  it("shows the populated state with the summary, the available tasks and a secondary Made for you button", async () => {
    fetchMock.mockResolvedValue(POPULATED);
    renderStrip();
    expect(await screen.findByText("Review four items, then try a short lesson.")).toBeTruthy();
    expect(screen.getByText("4 due for review")).toBeTruthy();
    expect(screen.getByText("Made for you lesson")).toBeTruthy();
    expect(screen.queryByText("2 new words")).toBeNull();
    const button = screen.getByRole("button", { name: "Open Made for you" });
    expect(button.className).toContain("sp-btn-secondary");
    expect(button.className).not.toContain("sp-btn-primary");
  });

  it("shows the empty cold-start state with a study TextLink and no plan tasks", async () => {
    fetchMock.mockResolvedValue(COLD_START);
    renderStrip();
    expect(await screen.findByText("Study characters first")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start studying" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Open Made for you" })).toBeNull();
  });

  it("shows the error Alert with a retry action and re-runs the request on retry", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    fetchMock.mockResolvedValueOnce(POPULATED);
    renderStrip();
    expect(await screen.findByText("We could not load your plan")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("4 due for review")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows the offline state and sends no request", () => {
    mockOnline = false;
    renderStrip();
    expect(screen.getByText("You are offline")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the card without a summary line and without an Alert when the summary is absent", async () => {
    fetchMock.mockResolvedValue({ ...POPULATED, summaryText: null });
    renderStrip();
    expect(await screen.findByText("4 due for review")).toBeTruthy();
    expect(screen.queryByText("Review four items, then try a short lesson.")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
