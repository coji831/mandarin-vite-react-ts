// @vitest-environment node
/**
 * ComprehensionStrategy — Story 35-12 (Q8 FE).
 *
 * Pins the strategy registration shape, the `passageId` requirement, the
 * normalisation of the backend comprehension shape into the FE question shape
 * (so `MultipleChoiceView` can be reused as-is), the choice local grade, and
 * the rule that a typed answer never claims a local verdict.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../services/quizService", () => ({
  quizService: { fetchQuestions: vi.fn() },
}));

import { comprehensionStrategy } from "../ComprehensionStrategy";
import { quizService } from "../../../services/quizService";
import type { ApiQuestion, QuizQuestion } from "../../../types";

const RAW_CHOICE: ApiQuestion = {
  id: "comp-q-subject-0",
  audioKey: "",
  correctPinyin: "",
  correctTone: 0,
  category: "comprehension",
  question: "Who or what is this sentence about?",
  sentence: "小王昨天去了北京。",
  correctAnswer: "小王",
  choices: ["小王", "北京", "昨天"],
  correctIndex: 0,
  answerMode: "choice",
};

const RAW_TYPED: ApiQuestion = {
  ...RAW_CHOICE,
  id: "comp-q-typed-4",
  question: "Type who or what this sentence is about.",
  choices: [],
  correctIndex: -1,
  answerMode: "typed",
  acceptedAnswers: ["小王"],
};

describe("comprehensionStrategy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("declares the story-35-12 registration shape", () => {
    expect(comprehensionStrategy.type).toBe("comprehension");
    expect(comprehensionStrategy.label).toBe("Comprehension");
    expect(comprehensionStrategy.phase).toBe(3);
    expect(comprehensionStrategy.promptGlyph).toBe("show");
    expect(comprehensionStrategy.icon).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it("requires a passageId and never calls the API without one", async () => {
    await expect(comprehensionStrategy.generateQuestions(5)).rejects.toThrow(
      "Comprehension requires a passageId",
    );
    expect(quizService.fetchQuestions).not.toHaveBeenCalled();
  });

  it("passes the passageId through and normalises the backend payload", async () => {
    vi.mocked(quizService.fetchQuestions).mockResolvedValue([
      RAW_CHOICE,
      RAW_TYPED,
    ] as unknown as QuizQuestion[]);

    const questions = await comprehensionStrategy.generateQuestions(5, "passage-1");

    expect(quizService.fetchQuestions).toHaveBeenCalledWith("comprehension", 5, "passage-1");
    expect(questions).toHaveLength(2);

    const [choice, typed] = questions;
    expect(choice).toMatchObject({
      id: "comp-q-subject-0",
      category: "comprehension",
      correctPinyin: "小王",
      correctTone: 0,
      answerMode: "choice",
      prompt: "小王昨天去了北京。 — Who or what is this sentence about?",
      options: [
        { id: "小王", glyph: "小王", meaning: "" },
        { id: "北京", glyph: "北京", meaning: "" },
        { id: "昨天", glyph: "昨天", meaning: "" },
      ],
    });
    expect(typed).toMatchObject({
      id: "comp-q-typed-4",
      answerMode: "typed",
      acceptedAnswers: ["小王"],
      correctAnswer: "小王",
    });
  });

  it("grades a choice answer locally and names the answer when wrong", () => {
    const choice: QuizQuestion = {
      id: "c1",
      audioKey: "",
      correctPinyin: "小王",
      correctTone: 0,
      category: "comprehension",
      correctAnswer: "小王",
      answerMode: "choice",
    };

    const right = comprehensionStrategy.evaluateAnswer(choice, "小王", 0);
    expect(right.correct).toBe(true);

    const wrong = comprehensionStrategy.evaluateAnswer(choice, "北京", 0);
    expect(wrong.correct).toBe(false);
    expect(wrong.feedback).toBe("Incorrect. The answer is 小王.");
  });

  it("never claims a local verdict for a typed answer", () => {
    const typed: QuizQuestion = {
      id: "t1",
      audioKey: "",
      correctPinyin: "小王",
      correctTone: 0,
      category: "comprehension",
      question: "Who or what is this sentence about?",
      sentence: "小王昨天去了北京。",
      correctAnswer: "小王",
      answerMode: "typed",
      acceptedAnswers: ["小王"],
    };

    // Matches acceptedAnswers, yet the local evaluation stays false — the
    // server decides typed comprehension correctness.
    expect(comprehensionStrategy.evaluateAnswer(typed, "小王", 0).correct).toBe(false);

    expect(comprehensionStrategy.feedbackFor?.(typed, true)).toBe("Correct. 小王昨天去了北京。");
    expect(comprehensionStrategy.feedbackFor?.(typed, false)).toBe(
      "Incorrect. The answer is 小王.",
    );
  });
});
