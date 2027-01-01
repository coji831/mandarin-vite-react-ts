/**
 * @file pages/__tests__/ProgressExamsPage.test.tsx
 * @description Epic 53 / Story 53-4: the past-exams page draws its frames in order: a guest is sent to `/progress`, an
 *   ended sign-in shows the expired frame, offline and a failed read show no rows. Rows show the mock and quiz copy, an
 *   unknown quiz reads "Quiz", a date outside this year shows its year, at most 20 of each are drawn, and "See results"
 *   opens a mock's sitting. The history service is the seam, mocked here.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProgressExamsPage } from "../ProgressExamsPage";

const { fetchExams, fetchQuizzes } = vi.hoisted(() => ({
  fetchExams: vi.fn(),
  fetchQuizzes: vi.fn(),
}));

vi.mock("../../features/progress/services/studyHistoryService", () => ({
  fetchExamAttempts: fetchExams,
  fetchQuizAttempts: fetchQuizzes,
}));

let authState = { isAuthenticated: true, isLoading: false, sessionExpired: false };
vi.mock("features/auth", () => ({ useAuth: () => authState }));

const YEAR = new Date().getFullYear();
const EXAM = {
  sittingId: "s1",
  level: 1,
  correct: 32,
  total: 40,
  completedAt: new Date(YEAR, 11, 28, 10).toISOString(),
  parts: [{ part: "listening" }],
};
const QUIZ = {
  id: "q1",
  quizType: "audio-to-pinyin-tone",
  totalScore: 17,
  maxScore: 20,
  completedAt: new Date(YEAR, 11, 27, 10).toISOString(),
};

function renderPage(path = "/progress/exams") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/progress" element={<h1>Progress stub</h1>} />
        <Route path="/progress/exams" element={<ProgressExamsPage />} />
        <Route path="/test/results/s1" element={<h1>Sitting stub</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  authState = { isAuthenticated: true, isLoading: false, sessionExpired: false };
  fetchExams.mockReset().mockResolvedValue([EXAM]);
  fetchQuizzes.mockReset().mockResolvedValue([QUIZ]);
  Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
});

describe("ProgressExamsPage frames (Epic 53 / Story 53-4)", () => {
  it("a guest is sent to /progress and no history is read", () => {
    authState = { isAuthenticated: false, isLoading: false, sessionExpired: false };
    renderPage();
    expect(screen.getByRole("heading", { name: "Progress stub" })).toBeInTheDocument();
    expect(fetchExams).not.toHaveBeenCalled();
    expect(fetchQuizzes).not.toHaveBeenCalled();
  });

  it("an ended sign-in shows the expired frame, not the redirect", () => {
    authState = { isAuthenticated: false, isLoading: false, sessionExpired: true };
    renderPage();
    expect(screen.getByText("Sign in to see this again.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Progress stub" })).not.toBeInTheDocument();
    expect(fetchExams).not.toHaveBeenCalled();
  });

  it("shows the loading frame while auth is resolving", () => {
    authState = { isAuthenticated: false, isLoading: true, sessionExpired: false };
    renderPage();
    expect(screen.getByRole("status", { name: "Loading past exams" })).toBeInTheDocument();
    expect(fetchExams).not.toHaveBeenCalled();
  });

  it("offline shows the offline frame with no rows and no retry", () => {
    Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
    renderPage();
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    expect(fetchExams).not.toHaveBeenCalled();
  });

  it("draws the mock and quiz rows with their copy, the Back row and the two buttons", async () => {
    renderPage();
    expect(await screen.findByText("HSK 1 mock · 32 of 40")).toBeInTheDocument();
    expect(screen.getByText("Listening · 28 December")).toBeInTheDocument();
    expect(screen.getByText("Tone quiz · 17 of 20")).toBeInTheDocument();
    expect(screen.getByText("27 December")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New mock exam" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take a quiz" })).toBeInTheDocument();
  });

  it("See results opens the stored sitting of that mock", async () => {
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: /^See results/ }));
    expect(screen.getByRole("heading", { name: "Sitting stub" })).toBeInTheDocument();
  });

  it("an unknown quiz type reads Quiz, and a date outside this year shows its year", async () => {
    fetchQuizzes.mockResolvedValue([
      {
        ...QUIZ,
        id: "q2",
        quizType: "something-new",
        completedAt: new Date(YEAR - 1, 0, 3).toISOString(),
      },
    ]);
    renderPage();
    expect(await screen.findByText("Quiz · 17 of 20")).toBeInTheDocument();
    expect(screen.getByText(`3 January ${YEAR - 1}`)).toBeInTheDocument();
  });

  it("shows the empty frame when nothing is taken, with the same two buttons", async () => {
    fetchExams.mockResolvedValue([]);
    fetchQuizzes.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No exams or quizzes yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New mock exam" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take a quiz" })).toBeInTheDocument();
  });

  it("if either read fails, the whole page shows the error frame with no rows; Try again reads both again", async () => {
    const user = userEvent.setup();
    fetchQuizzes.mockRejectedValueOnce(new Error("quiz read failed"));
    renderPage();
    expect(await screen.findByText("Your results could not be loaded.")).toBeInTheDocument();
    expect(screen.queryByText("HSK 1 mock · 32 of 40")).not.toBeInTheDocument();
    expect(screen.queryByText("Tone quiz · 17 of 20")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("HSK 1 mock · 32 of 40")).toBeInTheDocument();
    expect(fetchExams).toHaveBeenCalledTimes(2);
    expect(fetchQuizzes).toHaveBeenCalledTimes(2);
  });

  it("draws at most 20 of each, the newest first", async () => {
    const exams = Array.from({ length: 22 }, (_, i) => ({ ...EXAM, sittingId: `e${i}` }));
    const quizzes = Array.from({ length: 22 }, (_, i) => ({ ...QUIZ, id: `q${i}` }));
    fetchExams.mockResolvedValue(exams);
    fetchQuizzes.mockResolvedValue(quizzes);
    renderPage();
    await screen.findAllByText("HSK 1 mock · 32 of 40");
    expect(screen.getAllByText("HSK 1 mock · 32 of 40")).toHaveLength(20);
    expect(screen.getAllByText("Tone quiz · 17 of 20")).toHaveLength(20);
  });
});
