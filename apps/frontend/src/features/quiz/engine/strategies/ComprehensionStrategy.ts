/**
 * ComprehensionStrategy.ts — Q8 `comprehension` (Epic 35 / Story 35-12, D9).
 *
 * Questions come from a passage: `GET /v1/quiz/questions?type=comprehension&passageId=…`
 * returns five deterministic items, the last of which is typed
 * (`answerMode: "typed"` + `acceptedAnswers`). Choice items reuse
 * `MultipleChoiceView`, so the wire shape is normalised into the fields that
 * view already reads (`prompt` + `options`), while the comprehension fields
 * (`question`, `sentence`, `answerMode`, `acceptedAnswers`) stay on the
 * question for `ComprehensionQuestionView`.
 *
 * Answer encoding: the existing answer body — `pinyinInput` = the typed text
 * (or chosen option), `selectedTone` = 0, `category` = "comprehension".
 * Typed correctness is decided server-side from the attempt's `passageId`
 * (Story 35-11): the local evaluation never claims a typed verdict true, and
 * `feedbackFor` rebuilds the sentence from the server's authoritative verdict.
 */
import type { ApiQuestion, AnswerResult, QuizQuestion, QuizStrategy } from "../../types";
import { quizService } from "../../services/quizService";

function comprehensionAnswer(question: QuizQuestion): string {
  return question.correctAnswer ?? question.correctPinyin;
}

function comprehensionFeedback(question: QuizQuestion, correct: boolean): string {
  const answer = comprehensionAnswer(question);
  const sentence = question.sentence ?? question.chinese;
  if (correct) {
    return sentence ? `Correct. ${sentence}` : "Correct.";
  }
  return `Incorrect. The answer is ${answer}.`;
}

/** Normalise one backend comprehension question into the FE question shape. */
function toQuizQuestion(raw: ApiQuestion): QuizQuestion {
  const choices = raw.choices ?? [];
  const answerMode = raw.answerMode ?? "choice";
  const promptText = raw.question ?? raw.prompt ?? "";
  const sentence = raw.sentence ?? raw.chinese ?? "";
  const prompt = sentence && promptText ? `${sentence} — ${promptText}` : promptText || sentence;

  return {
    id: raw.id,
    audioKey: raw.audioKey ?? "",
    correctPinyin: raw.correctAnswer ?? raw.correctPinyin ?? "",
    correctTone: 0,
    category: raw.category ?? "comprehension",
    prompt,
    options: choices.map((choice) => ({ id: choice, glyph: choice, meaning: "" })),
    question: raw.question,
    sentence: raw.sentence,
    choices,
    correctIndex: raw.correctIndex,
    correctAnswer: raw.correctAnswer,
    answerMode,
    acceptedAnswers: raw.acceptedAnswers,
  };
}

export const comprehensionStrategy: QuizStrategy = {
  type: "comprehension",
  label: "Comprehension",
  // Display-only; a text glyph keeps emoji out of the icon surface.
  icon: "\u25A4",
  phase: 3,
  promptGlyph: "show",

  async generateQuestions(count?: number, passageId?: string): Promise<QuizQuestion[]> {
    if (!passageId) {
      throw new Error("Comprehension requires a passageId");
    }
    const questions = await quizService.fetchQuestions("comprehension", count ?? 10, passageId);
    return questions.map((question) => toQuizQuestion(question as ApiQuestion));
  },

  evaluateAnswer(question: QuizQuestion, pinyin: string, _tone: number): AnswerResult {
    const chosen = (pinyin ?? "").trim();
    const answer = comprehensionAnswer(question);
    // Typed comprehension answers are graded server-side; never claim a local
    // verdict for them. Choice items grade locally for optimistic UI and the
    // backend remains authoritative in the store.
    const correct = question.answerMode !== "typed" && chosen === answer;

    return {
      correct,
      userPinyin: chosen,
      userTone: 0,
      correctPinyin: answer,
      correctTone: 0,
      feedback: comprehensionFeedback(question, correct),
      toneDescription: "",
    };
  },

  feedbackFor(question: QuizQuestion, correct: boolean): string {
    return comprehensionFeedback(question, correct);
  },
};
