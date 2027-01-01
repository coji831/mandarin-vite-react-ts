/**
 * "Back to quizzes" in the quiz empty states must navigate to the quiz index
 * (`test_quiz`). Each view is rendered at another route; the test passes only
 * when the click lands on the quiz index route.
 */
import type { ReactElement } from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { test_quiz } from "shared/constants";
import { ClozeQuestionView } from "../ClozeQuestionView";
import { DictationQuestionView } from "../DictationQuestionView";
import { SentenceBuilderView } from "../SentenceBuilderView";
import { ToneJudgmentView } from "../ToneJudgmentView";
import { ComprehensionQuestionView } from "../ComprehensionQuestionView";
import { useQuizSessionStore } from "../../../stores/quizSessionStore";
import { createInitialSession } from "../../../types";

const OPTIONS = [
  { value: "a", label: "a" },
  { value: "b", label: "b" },
];

function renderFromElsewhere(element: ReactElement) {
  return render(
    <MemoryRouter initialEntries={["/somewhere-else"]}>
      <Routes>
        <Route path="/somewhere-else" element={element} />
        <Route path={test_quiz} element={<p>Quiz index</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Back to quizzes in quiz empty states", () => {
  beforeEach(() => {
    useQuizSessionStore.setState({
      ...createInitialSession("comprehension"),
      phase: "INPUT",
      questions: [],
      currentIndex: 0,
    });
  });

  it.each([
    [
      "ClozeQuestionView",
      <ClozeQuestionView
        key="cloze"
        patternName="pattern"
        gloss="gloss"
        sentenceBefore="before"
        sentenceAfter="after"
        options={OPTIONS}
        empty
      />,
    ],
    [
      "DictationQuestionView",
      <DictationQuestionView
        key="dictation"
        instruction="Type what you hear."
        fieldLabel="Your transcription"
        answer=""
        empty
      />,
    ],
    [
      "SentenceBuilderView",
      <SentenceBuilderView key="sentence" gloss="gloss" bank={[]} answer={[]} empty />,
    ],
    [
      "ToneJudgmentView",
      <ToneJudgmentView
        key="tone"
        ruleName="rule-3rd-sandhi"
        syllables={[]}
        question="Which tone?"
        options={OPTIONS}
        empty
      />,
    ],
    ["ComprehensionQuestionView", <ComprehensionQuestionView key="comprehension" />],
  ])("%s navigates to the quiz index", (_name, element) => {
    renderFromElsewhere(element);

    fireEvent.click(screen.getByRole("button", { name: "Back to quizzes" }));

    expect(screen.getByText("Quiz index")).toBeInTheDocument();
  });
});
