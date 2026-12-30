/**
 * @file features/readers/hooks/useReadingPosition.ts
 * @description Scroll state of the reader (Epic 54 / Story 54-3): restores an unfinished text to
 * its saved sentence once per mount, and reports the reading position as the highest sentence at
 * least half on screen. The page scrolls, so the viewport is the observer root. The hook returns
 * the ref and element id the sentence list needs; the component only renders.
 */
import { useEffect, useRef, type RefObject } from "react";

export type UseReadingPositionOptions = {
  passageId: string;
  /** Count of sentences rendered; the observer re-attaches when it changes. */
  sentenceCount: number;
  /** Sentence to scroll to once, or null. Index 0 needs no restore. */
  restoreToSentence: number | null;
  /** Reported as the reader's position (the highest sentence on screen). */
  onSentenceVisible: (index: number) => void;
};

export type UseReadingPositionResult = {
  sentencesRef: RefObject<HTMLDivElement | null>;
  sentencesId: string;
};

export function useReadingPosition({
  passageId,
  sentenceCount,
  restoreToSentence,
  onSentenceVisible,
}: UseReadingPositionOptions): UseReadingPositionResult {
  const sentencesRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);
  const sentencesId = `reader-sentences-${passageId}`;

  // Scroll back to the saved sentence once per mount. The flag is set only when the target is
  // rendered: a sentence list that is not there yet (or lacks the index) leaves it unset, and the
  // effect runs again when the count changes, so a later render still restores.
  useEffect(() => {
    if (restoredRef.current || restoreToSentence === null || restoreToSentence <= 0) return;
    const target = sentencesRef.current?.querySelector<HTMLElement>(
      `[data-sentence-index="${restoreToSentence}"]`,
    );
    if (!target) return;
    restoredRef.current = true;
    target.scrollIntoView({ block: "center" });
  }, [restoreToSentence, sentenceCount]);

  // The latest callback is read through a ref so a new callback identity does not rebuild the observer.
  const onSentenceVisibleRef = useRef(onSentenceVisible);
  useEffect(() => {
    onSentenceVisibleRef.current = onSentenceVisible;
  }, [onSentenceVisible]);

  useEffect(() => {
    const root = sentencesRef.current;
    if (!root) return;
    const targets = root.querySelectorAll<HTMLElement>("[data-sentence-index]");
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)
          .map((entry) => Number((entry.target as HTMLElement).dataset.sentenceIndex))
          .filter((index) => Number.isFinite(index));
        if (visible.length > 0) {
          onSentenceVisibleRef.current(Math.max(...visible));
        }
      },
      { root: null, threshold: [0.5] },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [passageId, sentenceCount]);

  return { sentencesRef, sentencesId };
}
