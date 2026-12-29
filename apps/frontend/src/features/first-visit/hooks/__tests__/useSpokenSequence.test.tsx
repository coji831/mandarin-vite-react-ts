/**
 * @file features/first-visit/hooks/__tests__/useSpokenSequence.test.tsx
 * @description Unit tests for the spoken sequence (Epic 52 / Story 52-3): each item plays through the shared audio hook
 *   with `textIsChinese`, the next item starts after the previous one stops, stop cancels the rest, and an audio error
 *   reports unavailable. The shared audio hook is replaced at its boundary with a controllable status.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioStatus } from "shared/audio";

const mocks = vi.hoisted(() => ({
  audio: {
    play: vi.fn(),
    stop: vi.fn(),
    status: "idle" as AudioStatus,
    error: null as string | null,
  },
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => mocks.audio,
}));

import { useSpokenSequence } from "../useSpokenSequence";

function setStatus(status: AudioStatus) {
  mocks.audio.status = status;
}

describe("useSpokenSequence", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.audio.status = "idle";
    mocks.audio.error = null;
  });

  it("speaks the first item as Chinese text on start", () => {
    const { result } = renderHook(() => useSpokenSequence());
    act(() => result.current.start(["妈", "麻"]));

    expect(mocks.audio.play).toHaveBeenCalledWith("妈", { textIsChinese: true });
    expect(result.current.active).toBe(true);
  });

  it("starts the next item only after the previous one stopped", () => {
    const { result, rerender } = renderHook(() => useSpokenSequence());
    act(() => result.current.start(["妈", "麻"]));

    setStatus("loading");
    rerender();
    setStatus("playing");
    rerender();
    expect(mocks.audio.play).toHaveBeenCalledTimes(1);

    setStatus("stopped");
    rerender();
    expect(mocks.audio.play).toHaveBeenCalledTimes(2);
    expect(mocks.audio.play).toHaveBeenLastCalledWith("麻", { textIsChinese: true });
  });

  it("ends the sequence after the last item stops", () => {
    const { result, rerender } = renderHook(() => useSpokenSequence());
    act(() => result.current.start(["妈"]));
    setStatus("playing");
    rerender();
    setStatus("stopped");
    rerender();

    expect(mocks.audio.play).toHaveBeenCalledTimes(1);
    expect(result.current.active).toBe(false);
  });

  it("stop cancels the rest of the sequence", () => {
    const { result, rerender } = renderHook(() => useSpokenSequence());
    act(() => result.current.start(["妈", "麻"]));
    setStatus("playing");
    rerender();
    act(() => result.current.stop());
    expect(mocks.audio.stop).toHaveBeenCalled();

    setStatus("stopped");
    rerender();
    expect(mocks.audio.play).toHaveBeenCalledTimes(1);
    expect(result.current.active).toBe(false);
  });

  it("reports unavailable when the audio fails", () => {
    const { result, rerender } = renderHook(() => useSpokenSequence());
    act(() => result.current.start(["妈", "麻"]));
    setStatus("error");
    rerender();

    expect(result.current.unavailable).toBe(true);
    expect(result.current.active).toBe(false);
    expect(mocks.audio.play).toHaveBeenCalledTimes(1);
  });

  it("reports unavailable when the audio hook carries an error", () => {
    mocks.audio.error = "No audio device";
    const { result } = renderHook(() => useSpokenSequence());
    expect(result.current.unavailable).toBe(true);
  });

  it("ignores an empty start", () => {
    const { result } = renderHook(() => useSpokenSequence());
    act(() => result.current.start([]));
    expect(mocks.audio.play).not.toHaveBeenCalled();
    expect(result.current.active).toBe(false);
  });
});
