/**
 * @file pages/practices/__tests__/QuizSessionPage.test.tsx
 * @description Tests for QuizSessionPage — session title is a real h1 (WCAG).
 * VisFix W4: the "📝 Quiz — <strategy>" title was a generic span; it is now an
 * <h1> so the page exposes a single top-level heading.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { QuizSessionPage } from "../QuizSessionPage";
import { useQuizSessionStore } from "features/quiz";

const { mockTrack } = vi.hoisted(() => ({
  mockTrack: { value: "standard_hsk" as string | null, gateLoading: false },
}));

vi.mock("shared/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/hooks")>();
  return {
    ...actual,
    usePhaseGate: () => ({
      phaseGate: { track: mockTrack.value },
      isLoading: mockTrack.gateLoading,
    }),
    useAudioItemPlayback: () => ({
      play: vi.fn(),
      isPlaying: false,
      isLoading: false,
      status: "idle",
      error: null,
    }),
  };
});

// Stub the engine + render children so the test only exercises the header.
vi.mock("features/quiz", async (importOriginal) => {
  const actual = await importOriginal<typeof import("features/quiz")>();
  return {
    ...actual,
    useQuizEngine: vi.fn(),
    getStrategy: vi.fn(() => ({
      id: "ime-simulator",
      label: "IME Simulator",
      phase: 2,
    })),
    QuizRouter: () => <div>quiz-content</div>,
    Timer: () => <div>timer</div>,
    QuizProgressBar: () => <div>progress</div>,
  };
});

describe("QuizSessionPage", () => {
  beforeEach(() => {
    // Park the session in a non-loading phase so the header (with the h1) renders.
    useQuizSessionStore.setState({
      phase: "INPUT",
      questions: [],
      currentIndex: 0,
      score: 0,
      strategyConfig: null,
      error: null,
    });
    mockTrack.value = "standard_hsk";
    mockTrack.gateLoading = false;
  });

  it("renders the session title as an h1", () => {
    render(<QuizSessionPage strategyType="ime-simulator" />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("IME Simulator");
  });

  it("threads passageId to useQuizEngine for comprehension (Story 35-12)", async () => {
    const { useQuizEngine } = await import("features/quiz");
    vi.mocked(useQuizEngine).mockClear();

    render(<QuizSessionPage strategyType="comprehension" passageId="passage-1" />);

    expect(useQuizEngine).toHaveBeenCalledWith("comprehension", "passage-1");
  });

  // Epic 38 / Story 38-7: fast_casual audio-first states

  describe("fast_casual audio-first", () => {
    const question = { id: "q1", character: "大" };

    beforeEach(() => {
      mockTrack.value = "fast_casual";
    });

    it("renders the skeleton while the session loads", () => {
      useQuizSessionStore.setState({ phase: "LOADING" });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.getByLabelText("Loading audio-first session")).toBeInTheDocument();
    });

    it("renders the skeleton, not the generic loader, while the track loads", () => {
      mockTrack.value = null;
      mockTrack.gateLoading = true;
      useQuizSessionStore.setState({ phase: "LOADING" });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.getByLabelText("Loading audio-first session")).toBeInTheDocument();
      expect(screen.queryByText("Loading quiz...")).toBeNull();
    });

    it("renders a retryable Alert on error", () => {
      const retry = vi.fn().mockResolvedValue(undefined);
      useQuizSessionStore.setState({ phase: "ERROR", error: "Boom", retry });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.getByText("Boom")).toBeInTheDocument();
      act(() => screen.getByRole("button", { name: "Try again" }).click());
      expect(retry).toHaveBeenCalledTimes(1);
    });

    it("renders the empty state when there are no questions", () => {
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.getByText("Nothing to listen to yet")).toBeInTheDocument();
    });

    it("shows the answer window on a question phase", () => {
      useQuizSessionStore.setState({ questions: [question] as never });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.getByText("5 s")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Replay audio" })).toBeInTheDocument();
    });

    it("shows no window on the standard_hsk track", () => {
      mockTrack.value = "standard_hsk";
      useQuizSessionStore.setState({ questions: [question] as never });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      expect(screen.queryByText("5 s")).toBeNull();
    });

    it("submits an empty answer on expiry and speaks it after the cue unmounts", () => {
      vi.useFakeTimers();
      const submitAnswer = vi.fn().mockResolvedValue(undefined);
      useQuizSessionStore.setState({ questions: [question] as never, submitAnswer });
      render(<QuizSessionPage strategyType="ime-simulator" />);
      act(() => vi.advanceTimersByTime(5000));
      expect(submitAnswer).toHaveBeenCalledWith("", 0);
      // The store moves to FEEDBACK: the cue unmounts, the host region stays.
      act(() => useQuizSessionStore.setState({ phase: "FEEDBACK" }));
      vi.useRealTimers();
      expect(screen.queryByRole("button", { name: "Replay audio" })).toBeNull();
      expect(
        screen.getAllByRole("status").some((el) => /Time's up/.test(el.textContent ?? "")),
      ).toBe(true);
    });
  });
});
