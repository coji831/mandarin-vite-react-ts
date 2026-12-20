/**
 * useTranscriptScroll.ts
 * Epic 43 / Story 43-08 — keeps the transcript pinned to the newest turn only while the reader is at
 * the bottom. Scrolling up stops the autoscroll and shows a jump-to-latest control. State lives here,
 * never in `components/` (repo rule).
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** How close to the bottom, in CSS pixels, still counts as "at the bottom". */
export const AT_BOTTOM_THRESHOLD_PX = 24;

export interface UseTranscriptScrollResult {
  scrollRef: RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  showJumpToLatest: boolean;
  jumpToLatest: () => void;
}

/**
 * `trigger` is any value that changes when the transcript grows (the turn list). The effect runs on
 * each change and scrolls only when the reader was at the bottom before the change.
 */
export function useTranscriptScroll(trigger: unknown): UseTranscriptScrollResult {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const atBottomRef = useRef(true);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const onScroll = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const atBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight <= AT_BOTTOM_THRESHOLD_PX;
    atBottomRef.current = atBottom;
    setShowJumpToLatest(!atBottom);
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (element && atBottomRef.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [trigger]);

  const jumpToLatest = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    atBottomRef.current = true;
    setShowJumpToLatest(false);
  }, []);

  return { scrollRef, onScroll, showJumpToLatest, jumpToLatest };
}
