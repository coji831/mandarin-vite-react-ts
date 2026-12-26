/**
 * @file pages/practices/__tests__/QuizPage.test.tsx
 * @description Tests for QuizPage — the `?type=` query param is validated
 * against the strategy registry (via `getStrategy` through
 * `useSearchParamState`): a registered type renders the quiz session, an
 * unregistered/bogus type renders the quiz picker.
 * Story 22.4 follow-up (Review N1).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QuizPage } from "../QuizPage";

// Render a marker for the session so the test only exercises QuizPage's routing
// decision — QuizSessionPage's engine/store behavior is covered by its own test.
vi.mock("features/quiz", async (importOriginal) => ({
  ...(await importOriginal<typeof import("features/quiz")>()),
  useQuizCard: () => ({
    currentPhase: 1,
    label: "Pinyin",
    quizzes: [],
    takeQuiz: vi.fn(),
    timeline: [],
  }),
}));

vi.mock("../QuizSessionPage", () => ({
  QuizSessionPage: ({
    strategyType,
    passageId,
  }: {
    strategyType: string;
    passageId?: string | null;
  }) => (
    <div data-testid="quiz-session">
      session:{strategyType}
      {passageId ? `:${passageId}` : ""}
    </div>
  ),
}));

function renderQuizPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <QuizPage />
    </MemoryRouter>,
  );
}

describe("QuizPage", () => {
  it("renders the quiz session when ?type= matches a registered strategy", () => {
    renderQuizPage("/test/quiz?type=ime-simulator");
    expect(screen.getByTestId("quiz-session")).toHaveTextContent("session:ime-simulator");
  });

  it("renders the quiz session for an Epic 26 practice format (§26.4.4)", () => {
    // A registered id is the switch that makes the route a session; an
    // unregistered one falls through to the empty entry surface with no error.
    for (const id of ["cloze", "sentence-building", "listening-dictation", "tone-judgment"]) {
      const { unmount } = renderQuizPage(`/test/quiz?type=${id}`);
      expect(screen.getByTestId("quiz-session")).toHaveTextContent(`session:${id}`);
      unmount();
    }
  });

  it("threads ?passageId= to a comprehension session (Story 35-12)", () => {
    renderQuizPage("/test/quiz?type=comprehension&passageId=passage-1");
    expect(screen.getByTestId("quiz-session")).toHaveTextContent("session:comprehension:passage-1");
  });

  it("renders the quiz picker when ?type= is not a registered strategy", () => {
    renderQuizPage("/test/quiz?type=bogus");
    expect(screen.getByRole("heading", { name: "Phase Quiz" })).toBeInTheDocument();
    expect(screen.queryByTestId("quiz-session")).not.toBeInTheDocument();
  });

  it("renders the quiz picker when ?type= is absent", () => {
    renderQuizPage("/test/quiz");
    expect(screen.getByRole("heading", { name: "Phase Quiz" })).toBeInTheDocument();
    expect(screen.queryByTestId("quiz-session")).not.toBeInTheDocument();
  });
});
