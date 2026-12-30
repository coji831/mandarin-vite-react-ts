/**
 * @file features/readers/hooks/__tests__/useReadingPosition.test.tsx
 * @description The reader's scroll state (Epic 54 / Story 54-3): restores the saved sentence once per
 * mount, keeps a restore pending while the target is not rendered, and reports the highest sentence at
 * least half on screen through an IntersectionObserver.
 */
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { render } from "@testing-library/react";
import { useReadingPosition, type UseReadingPositionOptions } from "../useReadingPosition";

type Harness = UseReadingPositionOptions;

/** Renders the sentence list the hook observes and scrolls within. */
function ReadingHarness(props: Harness) {
  const { sentencesRef, sentencesId } = useReadingPosition(props);
  return (
    <div ref={sentencesRef} id={sentencesId}>
      {Array.from({ length: props.sentenceCount }, (_, index) => (
        <p key={index} data-sentence-index={index}>
          {`Sentence ${index}`}
        </p>
      ))}
    </div>
  );
}

const observers: FakeIntersectionObserver[] = [];

class FakeIntersectionObserver {
  callback: IntersectionObserverCallback;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  takeRecords() {
    return [];
  }
}

function latestObserver(): FakeIntersectionObserver {
  const observer = observers[observers.length - 1];
  if (!observer) throw new Error("no IntersectionObserver was created");
  return observer;
}

function entry(
  index: number,
  ratio: number,
  isIntersecting = ratio > 0,
): IntersectionObserverEntry {
  const target = document.querySelector(`[data-sentence-index="${index}"]`) as Element;
  return {
    target,
    isIntersecting,
    intersectionRatio: ratio,
  } as unknown as IntersectionObserverEntry;
}

const baseProps: Harness = {
  passageId: "p1",
  sentenceCount: 4,
  restoreToSentence: null,
  onSentenceVisible: () => {},
};

describe("useReadingPosition", () => {
  let scrollIntoView: Mock<(options?: ScrollIntoViewOptions) => void>;
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    scrollIntoView = vi.fn<(options?: ScrollIntoViewOptions) => void>();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  describe("restore", () => {
    it("scrolls to the saved sentence once, and not again on a later render", () => {
      const { rerender } = render(<ReadingHarness {...baseProps} restoreToSentence={2} />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "center" });

      rerender(<ReadingHarness {...baseProps} restoreToSentence={2} />);
      rerender(<ReadingHarness {...baseProps} restoreToSentence={3} sentenceCount={6} />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it("does not restore index 0 or a null target", () => {
      const { rerender } = render(<ReadingHarness {...baseProps} restoreToSentence={0} />);
      rerender(<ReadingHarness {...baseProps} restoreToSentence={null} />);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("keeps the restore pending when the saved sentence is not rendered yet, then restores", () => {
      // The list has 3 sentences, so index 5 is not there: nothing scrolls and the flag stays unset.
      const { rerender } = render(
        <ReadingHarness {...baseProps} sentenceCount={3} restoreToSentence={5} />,
      );
      expect(scrollIntoView).not.toHaveBeenCalled();

      // A later render brings the sentence in: the pending restore now lands.
      rerender(<ReadingHarness {...baseProps} sentenceCount={6} restoreToSentence={5} />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);

      rerender(<ReadingHarness {...baseProps} sentenceCount={6} restoreToSentence={5} />);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
  });

  describe("position", () => {
    it("reports the highest sentence that is at least half on screen", () => {
      const onSentenceVisible = vi.fn();
      render(<ReadingHarness {...baseProps} onSentenceVisible={onSentenceVisible} />);

      const observer = latestObserver();
      expect(observer.observed).toHaveLength(4);

      observer.callback(
        [entry(1, 0.9), entry(2, 0.6), entry(3, 0.3, true)],
        undefined as unknown as IntersectionObserver,
      );
      expect(onSentenceVisible).toHaveBeenCalledTimes(1);
      expect(onSentenceVisible).toHaveBeenLastCalledWith(2);
    });

    it("reports nothing when no sentence is at least half on screen", () => {
      const onSentenceVisible = vi.fn();
      render(<ReadingHarness {...baseProps} onSentenceVisible={onSentenceVisible} />);

      latestObserver().callback(
        [entry(0, 0.2, true), entry(1, 0, false)],
        undefined as unknown as IntersectionObserver,
      );
      expect(onSentenceVisible).not.toHaveBeenCalled();
    });

    it("uses the latest callback without rebuilding the observer", () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(<ReadingHarness {...baseProps} onSentenceVisible={first} />);
      rerender(<ReadingHarness {...baseProps} onSentenceVisible={second} />);

      expect(observers).toHaveLength(1);
      latestObserver().callback([entry(3, 1)], undefined as unknown as IntersectionObserver);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledWith(3);
    });

    it("disconnects the observer on unmount", () => {
      const { unmount } = render(<ReadingHarness {...baseProps} />);
      const observer = latestObserver();
      unmount();
      expect(observer.disconnected).toBe(true);
    });
  });
});
