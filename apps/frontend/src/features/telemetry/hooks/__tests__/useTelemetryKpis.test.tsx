/**
 * useTelemetryKpis.test.tsx — Epic 47 / Story 47-10. Loads on mount to ready; an error moves to error; offline sends
 * no request; retry reloads after an error. The service and the connection are faked at their boundaries.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { FULL_REPORT } from "../../__fixtures__/telemetryFixtures";

const fetchTelemetryKpis = vi.fn();
let online = true;

vi.mock("../../services", () => ({
  fetchTelemetryKpis: () => fetchTelemetryKpis(),
}));
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => online }));

import { useTelemetryKpis } from "../useTelemetryKpis";

beforeEach(() => {
  fetchTelemetryKpis.mockReset();
  online = true;
});

describe("useTelemetryKpis", () => {
  it("loads the report on mount and reaches ready", async () => {
    fetchTelemetryKpis.mockResolvedValue(FULL_REPORT);
    const { result } = renderHook(() => useTelemetryKpis());
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.report).toEqual(FULL_REPORT);
    expect(result.current.offline).toBe(false);
    expect(fetchTelemetryKpis).toHaveBeenCalledTimes(1);
  });

  it("moves to error when the request fails", async () => {
    fetchTelemetryKpis.mockRejectedValue(new Error("LOAD_ERROR"));
    const { result } = renderHook(() => useTelemetryKpis());
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.report).toBeNull();
  });

  it("sends no request while offline and reports offline", () => {
    online = false;
    const { result } = renderHook(() => useTelemetryKpis());
    expect(result.current.offline).toBe(true);
    expect(fetchTelemetryKpis).not.toHaveBeenCalled();
  });

  it("retry reloads the report after an error", async () => {
    fetchTelemetryKpis.mockRejectedValueOnce(new Error("LOAD_ERROR"));
    fetchTelemetryKpis.mockResolvedValueOnce(FULL_REPORT);
    const { result } = renderHook(() => useTelemetryKpis());
    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(fetchTelemetryKpis).toHaveBeenCalledTimes(2);
  });
});
