/**
 * FeedbackView — §7 close-out contract
 *
 * The feedback card is the moment the learner reads their mistake, so it states
 * the verdict ONCE, marks it with the shared `Icon` (not emoji), and offers
 * exactly ONE primary — `Next Question` is the way on, `Play Again` the ghost.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { apiClient } from "shared/api";
import { render, screen } from "@testing-library/react";
import { FeedbackView } from "../FeedbackView";
import { useQuizSessionStore } from "../../stores/quizSessionStore";
import { AUTHORED_ANNOUNCEMENT_STRATEGIES } from "../../engine/constants";
import type { AnswerResult, QuizQuestion } from "../../types";

vi.mock("../../../auth", () => ({
  useAuth: () => ({ isAuthenticated: false }),
}));

const QUESTION: QuizQuestion = {
  id: "q1",
  audioKey: "bā",
  correctPinyin: "ba",
  correctTone: 1,
  category: "pinyin",
  displayPinyin: "bā",
  character: "八",
  meaning: "eight",
};

const WRONG_ANSWER: AnswerResult = {
  correct: false,
  userPinyin: "du",
  userTone: 1,
  correctPinyin: "ba",
  correctTone: 1,
  feedback: "",
  toneDescription: "high level",
};

const RIGHT_ANSWER: AnswerResult = { ...WRONG_ANSWER, correct: true, correctPinyin: "ba" };

function seed(answer: AnswerResult) {
  useQuizSessionStore.setState({
    questions: [QUESTION],
    answers: [answer],
    currentIndex: 0,
    strategyType: "audio-to-pinyin-tone",
  });
}

// No API in a unit test: requests fail as they do with no server running.
beforeEach(() => {
  vi.spyOn(apiClient, "get").mockRejectedValue(new Error("no API in unit tests"));
});

describe("FeedbackView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("states an incorrect verdict exactly once", () => {
    seed(WRONG_ANSWER);
    render(<FeedbackView />);

    expect(screen.getAllByText(/incorrect/i)).toHaveLength(1);
    expect(screen.getByText("Incorrect")).toBeInTheDocument();
    // The explanation states the fact, not the verdict again.
    expect(screen.getByText(/The audio was/i)).toBeInTheDocument();
  });

  it("offers exactly ONE primary action (Next Question)", () => {
    seed(WRONG_ANSWER);
    const { container } = render(<FeedbackView />);

    const primaries = Array.from(container.querySelectorAll(".sp-btn-primary")).map((el) =>
      (el.textContent ?? "").trim(),
    );
    expect(primaries).toHaveLength(1);
    expect(primaries[0]).toContain("Next Question");
    expect(screen.getByRole("button", { name: /Play Again/i }).className).not.toContain(
      "sp-btn-primary",
    );
  });

  it("keeps no emoji in the verdict", () => {
    seed(RIGHT_ANSWER);
    const { container } = render(<FeedbackView />);

    expect(container.textContent).not.toMatch(/✅|❌/);
    expect(screen.getByText("Correct")).toBeInTheDocument();
  });

  it("uses the authored verdict branch and names the answer for comprehension", () => {
    expect(AUTHORED_ANNOUNCEMENT_STRATEGIES.has("comprehension")).toBe(true);
    const question: QuizQuestion = {
      id: "comp-q-typed-4",
      audioKey: "",
      correctPinyin: "小王",
      correctTone: 0,
      category: "comprehension",
      question: "Who or what is this sentence about?",
      sentence: "小王昨天去了北京。",
      correctAnswer: "小王",
      answerMode: "typed",
    };
    useQuizSessionStore.setState({
      questions: [question],
      answers: [
        {
          ...WRONG_ANSWER,
          userPinyin: "小李",
          correctPinyin: "小王",
          feedback: "Incorrect. The answer is 小王.",
        },
      ],
      currentIndex: 0,
      strategyType: "comprehension",
    });
    render(<FeedbackView />);

    expect(screen.getByText("Incorrect")).toBeInTheDocument();
    expect(screen.getByText("You answered: 小李")).toBeInTheDocument();
    expect(screen.getByText("The answer is 小王.")).toBeInTheDocument();
  });
});
