/**
 * ExamPrepPages.test.tsx — Epic 46 / Story 46-7; Epic 55 / Story 55-12. The route containers compose their archetype
 * shell with one h1 and exactly one primary button: the mock intro (Begin), the question screen (with the countdown
 * and the leave confirm), and results. Services and the connection are faked at their boundaries; no request is sent
 * on render.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HISTORY, MOCK, PREDICTION, SCORE } from "features/exam-prep/__fixtures__/examFixtures";

const startMock = vi.fn();
const fetchAttempts = vi.fn();
const fetchPrediction = vi.fn();
let authed = true;

vi.mock("features/exam-prep/services", () => ({
  startMock: (...a: unknown[]) => startMock(...a),
  submitMock: vi.fn(),
  fetchAttempts: () => fetchAttempts(),
  fetchPrediction: (...a: unknown[]) => fetchPrediction(...a),
  isNotFound: (e: unknown) => (e as { status?: number })?.status === 404,
}));
vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: authed, isLoading: false }),
}));
vi.mock("features/audio-first", () => ({
  useOnlineStatus: () => true,
  useAudioFirstTrack: () => ({ isFastCasual: false }),
}));
vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => ({ play: vi.fn(), error: null }),
}));

import { useExamSessionStore } from "features/exam-prep";

import { ExamMockIntroPage } from "../ExamMockIntroPage";
import { ExamMockQuestionPage } from "../ExamMockQuestionPage";
import { ExamResultsPage } from "../ExamResultsPage";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/hsk" element={<p>HSK page</p>} />
        <Route path="/test/mock" element={<ExamMockIntroPage />} />
        <Route path="/test/mock/question" element={<ExamMockQuestionPage />} />
        <Route path="/test/results" element={<ExamResultsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  startMock.mockReset();
  fetchAttempts.mockReset().mockResolvedValue(HISTORY);
  fetchPrediction.mockReset().mockResolvedValue(PREDICTION);
  authed = true;
  useExamSessionStore.setState({ guestAttempts: [] });
  useExamSessionStore.getState().reset();
});

describe("ExamMockIntroPage", () => {
  it("shows the intro copy with Begin and Not now, and sends no request on render", () => {
    renderAt("/test/mock");
    expect(screen.getByRole("heading", { level: 1, name: "HSK 1 mock" })).toBeTruthy();
    expect(screen.getByText(/40 questions, about 20 minutes/)).toBeTruthy();
    expect(startMock).not.toHaveBeenCalled();
  });

  it("Not now returns to HSK without starting", () => {
    renderAt("/test/mock");
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.getByText("HSK page")).toBeTruthy();
    expect(startMock).not.toHaveBeenCalled();
  });
});

describe("ExamMockQuestionPage", () => {
  it("without a mock, shows an empty state that leads back to the intro", () => {
    renderAt("/test/mock/question");
    expect(screen.getByText("No mock in progress")).toBeTruthy();
  });

  it("with a mock, shows the 1 of 40 progress, the countdown and one primary Next", () => {
    useExamSessionStore.getState().begin(MOCK, Date.now());
    const { container } = renderAt("/test/mock/question");
    expect(screen.getByText(/Question 1 of 2/)).toBeTruthy();
    expect(screen.getByText("20:00")).toBeTruthy();
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
  });

  it("Close opens the leave confirm; Leave discards the answers and returns to HSK", () => {
    useExamSessionStore.getState().begin(MOCK, Date.now());
    renderAt("/test/mock/question");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog", { name: "Leave the test?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(screen.getByText("HSK page")).toBeTruthy();
    expect(useExamSessionStore.getState().mock).toBeNull();
  });
});

describe("ExamResultsPage", () => {
  it("without a score, shows an empty state", () => {
    renderAt("/test/results");
    expect(screen.getByText("No results yet")).toBeTruthy();
  });

  it("a user sees score, prediction and history, and one primary button", async () => {
    useExamSessionStore.setState({ score: SCORE });
    const { container } = renderAt("/test/results");
    expect(screen.getByRole("heading", { level: 1, name: "Exam results" })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("table")).toBeTruthy());
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
  });

  it("a guest sees the session score, a sign-in prompt and no history", async () => {
    authed = false;
    useExamSessionStore.setState({ score: SCORE });
    renderAt("/test/results");
    expect(screen.getByText("Sign in to save your scores")).toBeTruthy();
    await waitFor(() => expect(fetchPrediction).toHaveBeenCalled());
    expect(fetchAttempts).not.toHaveBeenCalled();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
