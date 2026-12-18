/**
 * @file apps/backend/src/modules/quiz/strategies/__tests__/ComprehensionQuizStrategy.test.ts
 * @description Unit tests for the comprehension strategy (Epic 35 / Story 35-11):
 *  - 5 questions, ≥ 1 typed in the last slot (`answerMode: "typed"` +
 *    `acceptedAnswers`), multiple-choice questions unchanged;
 *  - deterministic generation for the same passage (server re-derivation);
 *  - fallback typed prompt built from the same sentence when no element can be
 *    extracted.
 */

import { describe, it, expect } from "vitest";
import { comprehensionQuizStrategy } from "../ComprehensionQuizStrategy.js";
import type { ComprehensionPassage } from "../../types/index.js";

const PASSAGE: ComprehensionPassage = {
  id: "p_comp_fixture",
  content: {
    sentences: [
      { index: 0, text: "我是学生。" },
      { index: 1, text: "他是老师。" },
      { index: 2, text: "我们去学校。" },
      { index: 3, text: "她在家里。" },
      { index: 4, text: "今天天气很好。" },
    ],
  },
};

const MC_PROMPTS = [
  "Who or what is this sentence about?",
  "What action is described in this sentence?",
  "Where does this sentence take place?",
  "What is being described or mentioned in this sentence?",
];

describe("comprehensionQuizStrategy (Epic 35 / Story 35-11)", () => {
  it("emits 5 questions with a typed question in the last slot", async () => {
    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);

    expect(questions).toHaveLength(5);

    const last = questions[questions.length - 1];
    expect(last.answerMode).toBe("typed");
    expect(last.acceptedAnswers).toBeInstanceOf(Array);
    expect(last.acceptedAnswers!.length).toBeGreaterThan(0);
    expect(last.acceptedAnswers).toContain(last.correctAnswer);
    expect(last.choices).toEqual([]);
    expect(last.correctIndex).toBe(-1);
    expect(last.id).toBe("comp-q-typed-4");
  });

  it("keeps the multiple-choice questions unchanged (choice mode, choices + correctIndex)", async () => {
    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);
    const mcQuestions = questions.slice(0, -1);

    expect(mcQuestions.length).toBeGreaterThan(0);
    for (const question of mcQuestions) {
      expect(question.answerMode).toBe("choice");
      expect(question.acceptedAnswers).toBeUndefined();
      expect(MC_PROMPTS).toContain(question.question);
      expect(question.choices.length).toBeGreaterThan(0);
      expect(question.choices[question.correctIndex]).toBe(question.correctAnswer);
    }
  });

  it("is deterministic for the same passage (so submitAnswer can re-derive by index)", async () => {
    const first = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);
    const second = await comprehensionQuizStrategy.generateQuestions(undefined, PASSAGE);

    expect(second).toEqual(first);
  });

  it("still emits 5 questions when the passage has fewer than 5 sentences", async () => {
    const shortPassage: ComprehensionPassage = {
      id: "p_short",
      content: {
        sentences: [
          { index: 0, text: "我是学生。" },
          { index: 1, text: "她在家里。" },
        ],
      },
    };

    const questions = await comprehensionQuizStrategy.generateQuestions(undefined, shortPassage);

    expect(questions).toHaveLength(5);
    expect(questions[4].answerMode).toBe("typed");
    expect(questions[4].acceptedAnswers!.length).toBeGreaterThan(0);
  });

  it("builds a fallback typed prompt from the same sentence when no element is extractable", async () => {
    const noElementsPassage: ComprehensionPassage = {
      id: "p_no_elements",
      content: {
        sentences: [{ index: 0, text: "你好。" }],
      },
    };

    const questions = await comprehensionQuizStrategy.generateQuestions(
      undefined,
      noElementsPassage,
    );

    expect(questions).toHaveLength(5);
    const last = questions[4];
    expect(last.answerMode).toBe("typed");
    expect(last.type).toBe("sentence");
    expect(last.question).toBe("Type the sentence exactly as shown.");
    expect(last.sentence).toBe("你好。");
    expect(last.correctAnswer).toBe("你好。");
    expect(last.acceptedAnswers).toEqual(["你好。", "你好"]);
  });

  it("throws when no passage is supplied", async () => {
    await expect(comprehensionQuizStrategy.generateQuestions()).rejects.toThrow(
      "ComprehensionQuizStrategy requires a passage to generate questions",
    );
  });

  it("throws when the passage has no sentences", async () => {
    const emptyPassage: ComprehensionPassage = {
      id: "p_empty",
      content: { sentences: [] },
    };

    await expect(
      comprehensionQuizStrategy.generateQuestions(undefined, emptyPassage),
    ).rejects.toThrow("Passage has no sentences to generate questions from");
  });
});
