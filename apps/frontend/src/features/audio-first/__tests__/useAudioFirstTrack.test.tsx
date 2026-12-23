/**
 * @file features/audio-first/__tests__/useAudioFirstTrack.test.tsx
 * @description Unit tests for the tri-state track read in `useAudioFirstTrack` (Epic 48 bug fix).
 * The gate read is mocked so each branch of the tri-state is driven directly: loading, confirmed
 * Standard, confirmed Fast Casual, and unknown (a failed read, a null gate, or an unrecognised track).
 * A failed read must never resolve to Standard: that is the bug this file pins.
 */
import { renderHook } from "@testing-library/react";
import { LEARNING_TRACKS } from "@mandarin/shared-constants";
import type { PhaseGate } from "@mandarin/shared-types";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePhaseGate } from "shared/hooks";
import { useAudioFirstTrack } from "../hooks/useAudioFirstTrack";

vi.mock("shared/hooks", () => ({ usePhaseGate: vi.fn() }));

const mockedUsePhaseGate = vi.mocked(usePhaseGate);

function gateWithTrack(track: string): PhaseGate {
  return { id: "pg-1", track } as unknown as PhaseGate;
}

describe("useAudioFirstTrack tri-state", () => {
  const refetch = vi.fn();

  beforeEach(() => {
    refetch.mockReset();
  });

  it("reports loading with no claim while the gate read is in flight", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: null,
      isLoading: true,
      isError: false,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("loading");
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isFastCasual).toBe(false);
  });

  it("reports a confirmed Standard track as standard, never Fast Casual", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: gateWithTrack(LEARNING_TRACKS.STANDARD_HSK),
      isLoading: false,
      isError: false,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("standard");
    expect(result.current.isFastCasual).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("reports a confirmed Fast Casual track as fast_casual", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: gateWithTrack(LEARNING_TRACKS.FAST_CASUAL),
      isLoading: false,
      isError: false,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("fast_casual");
    expect(result.current.isFastCasual).toBe(true);
  });

  it("reports unknown, not standard, when the gate read failed", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: null,
      isLoading: false,
      isError: true,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("unknown");
    expect(result.current.isFastCasual).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("reports unknown when the gate is null without an error flag", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: null,
      isLoading: false,
      isError: false,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("unknown");
  });

  it("reports unknown for an unrecognised track value", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: gateWithTrack("some_future_track"),
      isLoading: false,
      isError: false,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());

    expect(result.current.status).toBe("unknown");
    expect(result.current.isFastCasual).toBe(false);
  });

  it("passes the gate read's refetch through so an unknown learner can retry", () => {
    mockedUsePhaseGate.mockReturnValue({
      phaseGate: null,
      isLoading: false,
      isError: true,
      refetch,
    });

    const { result } = renderHook(() => useAudioFirstTrack());
    result.current.refetch();

    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
