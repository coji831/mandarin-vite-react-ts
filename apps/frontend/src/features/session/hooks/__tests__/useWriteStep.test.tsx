/**
 * @file features/session/hooks/__tests__/useWriteStep.test.tsx
 * @description The write step's state: Check needs the stroke total, compares the canvas with it and saves the
 *   self-grade (sending, then saved or kept); Try again clears the canvas and keeps the total; a signed-out run cannot
 *   save. The run service is mocked (Epic 51 / Story 51-7).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { SessionRunItem } from "@mandarin/shared-types";

const mocks = vi.hoisted(() => ({ recordRunWrite: vi.fn() }));

vi.mock("../../services/runService", () => ({
  recordRunWrite: mocks.recordRunWrite,
}));

import { useWriteStep } from "../useWriteStep";

const item: SessionRunItem = {
  id: "c1",
  itemId: "大",
  character: "大",
  pinyin: "da4",
  meaning: "big",
  isNew: false,
  skillDimension: null,
};

function drawStrokes(result: ReturnType<typeof useWriteStep>, count: number) {
  for (let i = 0; i < count; i++) {
    act(() => {
      result.beginStroke({ x: 10, y: 10 });
      result.endStroke();
    });
  }
}

describe("useWriteStep", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.recordRunWrite.mockResolvedValue(true);
  });

  it("cannot check before the character's stroke total is known", () => {
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    drawStrokes(result.current, 8);

    let ran = true;
    act(() => {
      ran = result.current.check();
    });

    expect(ran).toBe(false);
    expect(result.current.needed).toBeNull();
    expect(result.current.result).toBeNull();
    expect(mocks.recordRunWrite).not.toHaveBeenCalled();
  });

  it("compares the strokes with the total and saves a needs_practice grade when they differ", async () => {
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    act(() => result.current.setNeeded(9));
    drawStrokes(result.current, 8);

    act(() => {
      expect(result.current.check()).toBe(true);
    });

    expect(result.current.result).toEqual({ written: 8, needed: 9, selfGrade: "needs_practice" });
    expect(result.current.status).toBe("sending");
    expect(mocks.recordRunWrite).toHaveBeenCalledWith("user-1", "大", "needs_practice");
    await waitFor(() => expect(result.current.status).toBe("saved"));
  });

  it("saves a got_it grade when the strokes match the total", async () => {
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    act(() => result.current.setNeeded(2));
    drawStrokes(result.current, 2);

    act(() => {
      result.current.check();
    });

    expect(result.current.result?.selfGrade).toBe("got_it");
    expect(mocks.recordRunWrite).toHaveBeenCalledWith("user-1", "大", "got_it");
  });

  it("settles on kept when the save does not send", async () => {
    mocks.recordRunWrite.mockResolvedValueOnce(false);
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    act(() => result.current.setNeeded(1));
    drawStrokes(result.current, 1);

    act(() => {
      result.current.check();
    });

    await waitFor(() => expect(result.current.status).toBe("kept"));
  });

  it("Try again clears the canvas and the result but keeps the stroke total", () => {
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    act(() => result.current.setNeeded(9));
    drawStrokes(result.current, 3);
    act(() => {
      result.current.check();
    });

    act(() => result.current.tryAgain());

    expect(result.current.strokes).toEqual([]);
    expect(result.current.result).toBeNull();
    expect(result.current.status).toBe("idle");
    expect(result.current.needed).toBe(9);
  });

  it("reset also forgets the stroke total for the next item", () => {
    const { result } = renderHook(() => useWriteStep(item, "user-1"));
    act(() => result.current.setNeeded(9));

    act(() => result.current.reset());

    expect(result.current.needed).toBeNull();
  });

  it("cannot save for a signed-out run", () => {
    const { result } = renderHook(() => useWriteStep(item, null));
    act(() => result.current.setNeeded(1));
    drawStrokes(result.current, 1);

    let ran = true;
    act(() => {
      ran = result.current.check();
    });

    expect(ran).toBe(false);
    expect(mocks.recordRunWrite).not.toHaveBeenCalled();
  });
});
