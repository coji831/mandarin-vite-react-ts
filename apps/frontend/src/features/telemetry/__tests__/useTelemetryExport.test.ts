/**
 * @file features/telemetry/__tests__/useTelemetryExport.test.ts
 * @description The telemetry export state: disabled reasons, the incomplete-report and failed-download messages,
 * and the dismiss action. The download and compliance check are mocked so the hook is tested alone.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { KpiReport } from "@mandarin/shared-types";
import { downloadKpiExport, missingComplianceIds } from "../logic";
import {
  TELEMETRY_EXPORT_FAILED_MESSAGE,
  TELEMETRY_EXPORT_INCOMPLETE_MESSAGE,
  TELEMETRY_EXPORT_REASON_NOT_READY,
  TELEMETRY_EXPORT_REASON_OFFLINE,
} from "../constants";
import { useTelemetryExport } from "../hooks/useTelemetryExport";

vi.mock("../logic", () => ({
  downloadKpiExport: vi.fn(),
  missingComplianceIds: vi.fn(),
}));

const report = { compliance: [] } as unknown as KpiReport;

describe("useTelemetryExport", () => {
  beforeEach(() => {
    vi.mocked(downloadKpiExport).mockReset();
    vi.mocked(missingComplianceIds).mockReset().mockReturnValue([]);
  });

  it("is disabled offline with the offline reason", () => {
    const { result } = renderHook(() => useTelemetryExport(report, "ready", true));
    expect(result.current.exportDisabled).toBe(true);
    expect(result.current.exportReason).toBe(TELEMETRY_EXPORT_REASON_OFFLINE);
  });

  it("is disabled until the report has loaded", () => {
    const { result } = renderHook(() => useTelemetryExport(null, "loading", false));
    expect(result.current.exportReason).toBe(TELEMETRY_EXPORT_REASON_NOT_READY);
  });

  it("is enabled once a report is ready", () => {
    const { result } = renderHook(() => useTelemetryExport(report, "ready", false));
    expect(result.current.exportDisabled).toBe(false);
    expect(result.current.exportReason).toBeNull();
  });

  it("downloads a complete report and clears no error", () => {
    const { result } = renderHook(() => useTelemetryExport(report, "ready", false));
    act(() => result.current.handleExport());
    expect(downloadKpiExport).toHaveBeenCalledWith(report);
    expect(result.current.exportError).toBeNull();
  });

  it("refuses an incomplete report and sets the incomplete message", () => {
    vi.mocked(missingComplianceIds).mockReturnValue(["CR-2"]);
    const { result } = renderHook(() => useTelemetryExport(report, "ready", false));
    act(() => result.current.handleExport());
    expect(downloadKpiExport).not.toHaveBeenCalled();
    expect(result.current.exportError).toBe(TELEMETRY_EXPORT_INCOMPLETE_MESSAGE);
  });

  it("sets the failed message when the download throws, then dismisses it", () => {
    vi.mocked(downloadKpiExport).mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = renderHook(() => useTelemetryExport(report, "ready", false));
    act(() => result.current.handleExport());
    expect(result.current.exportError).toBe(TELEMETRY_EXPORT_FAILED_MESSAGE);
    act(() => result.current.dismissExportError());
    expect(result.current.exportError).toBeNull();
  });
});
