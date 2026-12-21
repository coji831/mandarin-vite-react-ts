/**
 * useTranscriptScroll.test.ts — Epic 43 / Story 43-08. The 24px at-bottom threshold, the autoscroll gate
 * (a new turn scrolls only while the reader is at the bottom), the jump-to-latest control, and the return
 * to autoscroll once the reader is back at the bottom. The DOM element is a plain scroll-geometry stub.
 */
import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTranscriptScroll, AT_BOTTOM_THRESHOLD_PX } from "../useTranscriptScroll";

interface ScrollGeometry {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}

const VIEWPORT_HEIGHT = 400;
const CONTENT_HEIGHT = 1000;
const BOTTOM_SCROLL_TOP = CONTENT_HEIGHT - VIEWPORT_HEIGHT;

function renderScroll(initialTrigger: number) {
  return renderHook(({ trigger }: { trigger: number }) => useTranscriptScroll(trigger), {
    initialProps: { trigger: initialTrigger },
  });
}

/** Attaches a stub scroll container to the hook's ref, the way the transcript element would. */
function attachElement(
  result: ReturnType<typeof renderScroll>["result"],
  scrollTop: number,
): ScrollGeometry {
  const element: ScrollGeometry = {
    scrollHeight: CONTENT_HEIGHT,
    scrollTop,
    clientHeight: VIEWPORT_HEIGHT,
  };
  (result.current.scrollRef as { current: unknown }).current = element;
  return element;
}

describe("useTranscriptScroll", () => {
  it("counts a reader exactly AT_BOTTOM_THRESHOLD_PX above the bottom as at the bottom", () => {
    const { result } = renderScroll(0);
    attachElement(result, BOTTOM_SCROLL_TOP - AT_BOTTOM_THRESHOLD_PX);

    act(() => result.current.onScroll());
    expect(result.current.showJumpToLatest).toBe(false);
  });

  it("treats one pixel beyond the threshold as scrolled up and shows jump-to-latest", () => {
    const { result } = renderScroll(0);
    const element = attachElement(result, BOTTOM_SCROLL_TOP - AT_BOTTOM_THRESHOLD_PX - 1);

    act(() => result.current.onScroll());
    expect(result.current.showJumpToLatest).toBe(true);
    expect(element.scrollTop).toBe(BOTTOM_SCROLL_TOP - AT_BOTTOM_THRESHOLD_PX - 1);
  });

  it("autoscrolls to the newest turn when the trigger changes and the reader is at the bottom", () => {
    const { result, rerender } = renderScroll(0);
    const element = attachElement(result, BOTTOM_SCROLL_TOP);

    rerender({ trigger: 1 });
    expect(element.scrollTop).toBe(CONTENT_HEIGHT);
  });

  it("does not autoscroll while the reader is scrolled up", () => {
    const { result, rerender } = renderScroll(0);
    const element = attachElement(result, 100);

    act(() => result.current.onScroll());
    rerender({ trigger: 1 });

    expect(element.scrollTop).toBe(100);
    expect(result.current.showJumpToLatest).toBe(true);
  });

  it("resumes autoscroll once the reader scrolls back within the threshold", () => {
    const { result, rerender } = renderScroll(0);
    const element = attachElement(result, 100);

    act(() => result.current.onScroll());
    element.scrollTop = BOTTOM_SCROLL_TOP;
    act(() => result.current.onScroll());
    expect(result.current.showJumpToLatest).toBe(false);

    rerender({ trigger: 1 });
    expect(element.scrollTop).toBe(CONTENT_HEIGHT);
  });

  it("jumpToLatest scrolls to the bottom, hides the control and re-enables autoscroll", () => {
    const { result, rerender } = renderScroll(0);
    const element = attachElement(result, 100);

    act(() => result.current.onScroll());
    expect(result.current.showJumpToLatest).toBe(true);

    act(() => result.current.jumpToLatest());
    expect(element.scrollTop).toBe(CONTENT_HEIGHT);
    expect(result.current.showJumpToLatest).toBe(false);

    element.scrollTop = 0;
    rerender({ trigger: 1 });
    expect(element.scrollTop).toBe(CONTENT_HEIGHT);
  });

  it("ignores scroll and jump calls before the element is attached", () => {
    const { result } = renderScroll(0);

    act(() => result.current.onScroll());
    act(() => result.current.jumpToLatest());
    expect(result.current.showJumpToLatest).toBe(false);
  });
});
