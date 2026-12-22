/**
 * TelemetryReportsPage.test.tsx — Epic 47 / Story 47-10. The reports page renders the default, loading, empty,
 * error, insufficient, missing CR/PS row and offline states, and its export action. The KPI service and the
 * connection are faked at their boundaries; the hook and view run for real.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  EMPTY_REPORT,
  FULL_REPORT,
  INSUFFICIENT_REPORT,
  MISSING_ROWS_REPORT,
} from "features/telemetry/__fixtures__/telemetryFixtures";

const fetchTelemetryKpis = vi.fn();
let online = true;
let isAdmin = true;

vi.mock("features/telemetry/services", () => ({
  fetchTelemetryKpis: () => fetchTelemetryKpis(),
}));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));
vi.mock("features/auth", () => ({
  useAuth: () => ({ user: { id: "admin-1", isAdmin }, isLoading: false }),
}));

import { TelemetryReportsPage } from "../TelemetryReportsPage";

function renderPage() {
  return render(
    <MemoryRouter>
      <TelemetryReportsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchTelemetryKpis.mockReset();
  online = true;
  isAdmin = true;
});

describe("TelemetryReportsPage", () => {
  it("default: renders one h1, the headline tiles, both tables and the guest caption", async () => {
    fetchTelemetryKpis.mockResolvedValue(FULL_REPORT);
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Telemetry KPIs" })).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText("42.0%").length).toBeGreaterThan(0));
    expect(screen.getByRole("table", { name: "Headline metrics" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "Compliance rows" })).toBeTruthy();
    expect(
      screen.getByText("Registered learners only; guest activity is not counted"),
    ).toBeTruthy();
    expect(screen.queryByText(/Missing compliance rows/)).toBeNull();
  });

  it("guest caption: hidden for a signed-in non-admin", async () => {
    isAdmin = false;
    fetchTelemetryKpis.mockResolvedValue(FULL_REPORT);
    renderPage();
    await waitFor(() => expect(screen.getAllByText("42.0%").length).toBeGreaterThan(0));
    expect(
      screen.queryByText("Registered learners only; guest activity is not counted"),
    ).toBeNull();
  });

  it("loading: shows the tile skeleton list and no report content until the request settles", () => {
    fetchTelemetryKpis.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByRole("list", { name: "Headline KPIs loading" })).toBeTruthy();
    expect(screen.queryByText("No telemetry yet")).toBeNull();
  });

  it("empty: every headline metric is insufficient, so the empty state shows", async () => {
    fetchTelemetryKpis.mockResolvedValue(EMPTY_REPORT);
    renderPage();
    await waitFor(() => expect(screen.getByText("No telemetry yet")).toBeTruthy());
    expect(screen.getAllByText("\u2014").length).toBeGreaterThan(0);
  });

  it("error: shows the error alert with retry, and retry reloads the report", async () => {
    fetchTelemetryKpis.mockRejectedValueOnce(new Error("LOAD_ERROR"));
    fetchTelemetryKpis.mockResolvedValueOnce(FULL_REPORT);
    renderPage();
    await waitFor(() => expect(screen.getByText("Failed to load telemetry KPIs")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.getAllByText("42.0%").length).toBeGreaterThan(0));
    expect(fetchTelemetryKpis).toHaveBeenCalledTimes(2);
  });

  it("insufficient: a metric with an empty cohort shows the insufficient text and an em-dash, not 0%", async () => {
    fetchTelemetryKpis.mockResolvedValue(INSUFFICIENT_REPORT);
    renderPage();
    await waitFor(() => expect(screen.getAllByText("42.0%").length).toBeGreaterThan(0));
    expect(screen.getAllByText("Insufficient data").length).toBeGreaterThan(0);
    expect(screen.getAllByText("\u2014").length).toBeGreaterThan(0);
    expect(screen.queryByText("0.0%")).toBeNull();
  });

  it("missing CR/PS row: warns about the absent rows and still renders the others", async () => {
    fetchTelemetryKpis.mockResolvedValue(MISSING_ROWS_REPORT);
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Missing compliance rows: CR-03, PS-02")).toBeTruthy(),
    );
    expect(screen.getByText("CR-01")).toBeTruthy();
    expect(screen.getByRole("table", { name: "Compliance rows" })).toBeTruthy();
  });

  it("offline: warns, sends no request, and disables export with the reason linked by aria-describedby", () => {
    online = false;
    renderPage();
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect(fetchTelemetryKpis).not.toHaveBeenCalled();
    const exportButton = screen.getByRole("button", { name: "Export report" });
    expect(exportButton.hasAttribute("disabled")).toBe(true);
    const reasonId = exportButton.getAttribute("aria-describedby");
    expect(reasonId).toBeTruthy();
    expect(document.getElementById(reasonId as string)?.textContent).toBe(
      "Export needs a connection.",
    );
  });

  it("export of an incomplete report shows an error toast instead of downloading", async () => {
    fetchTelemetryKpis.mockResolvedValue(MISSING_ROWS_REPORT);
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Missing compliance rows: CR-03, PS-02")).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Export report" }));
    expect(
      screen.getByText("The report is incomplete, so it cannot be exported. Reload to try again."),
    ).toBeTruthy();
  });
});
