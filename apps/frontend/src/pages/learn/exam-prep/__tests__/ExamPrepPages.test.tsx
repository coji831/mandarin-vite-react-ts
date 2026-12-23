/**
 * ExamPrepPages.test.tsx — Epic 46 / Story 46-7. The three route containers compose their archetype shell with one h1
 * and exactly one primary button: picker (list), timed mock (detail, with the countdown), results (reports). Services
 * and the connection are faked at their boundaries; no request is sent on render.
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
vi.mock("features/audio-first", () => ({ useOnlineStatus: () => true }));
vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => ({ play: vi.fn() }),
}));

import { useExamSessionStore } from "features/exam-prep";
import { ExamPrepPage } from "../ExamPrepPage";
import { ExamMockPage } from "../ExamMockPage";
import { ExamResultsPage } from "../ExamResultsPage";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/learn/exam-prep" element={<ExamPrepPage />} />
        <Route path="/learn/exam-prep/mock" element={<ExamMockPage />} />
        <Route path="/learn/exam-prep/results" element={<ExamResultsPage />} />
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

describe("ExamPrepPage", () => {
  it("renders one h1, a card per part and one primary Start mock, with no request on render", () => {
    const { container } = renderAt("/learn/exam-prep");
    expect(screen.getByRole("heading", { level: 1, name: "Exam prep" })).toBeTruthy();
    expect(screen.getByText("Listening")).toBeTruthy();
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    expect(startMock).not.toHaveBeenCalled();
  });

  it("Start mock starts a mock and moves to the timed mock", async () => {
    startMock.mockResolvedValue(MOCK);
    renderAt("/learn/exam-prep");
    fireEvent.click(screen.getByRole("button", { name: "Start mock" }));
    await waitFor(() => expect(screen.getByText("Question 1 of 2. 0 answered.")).toBeTruthy());
    expect(screen.getByRole("heading", { level: 1, name: "Reading mock" })).toBeTruthy();
  });

  it("an empty part shows the empty state", async () => {
    startMock.mockRejectedValue({ status: 404 });
    renderAt("/learn/exam-prep");
    fireEvent.click(screen.getByText("Listening"));
    await waitFor(() => expect(screen.getByText("No mock exams yet")).toBeTruthy());
  });
});

describe("ExamMockPage", () => {
  it("without a mock, shows an empty state that leads back to the picker", () => {
    renderAt("/learn/exam-prep/mock");
    expect(screen.getByText("No mock in progress")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose a part" }));
    expect(screen.getByRole("heading", { level: 1, name: "Exam prep" })).toBeTruthy();
  });

  it("with a mock, shows the countdown and one primary Next", () => {
    useExamSessionStore.getState().begin(MOCK, Date.now());
    const { container } = renderAt("/learn/exam-prep/mock");
    expect(screen.getByText("2:00")).toBeTruthy();
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Next" })).toBeTruthy();
  });
});

describe("ExamResultsPage", () => {
  it("without a score, shows an empty state", () => {
    renderAt("/learn/exam-prep/results");
    expect(screen.getByText("No results yet")).toBeTruthy();
  });

  it("a user sees score, prediction and history, and one primary button", async () => {
    useExamSessionStore.setState({ score: SCORE });
    const { container } = renderAt("/learn/exam-prep/results");
    expect(screen.getByRole("heading", { level: 1, name: "Exam results" })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("table")).toBeTruthy());
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
  });

  it("a guest sees the session score, a sign-in prompt and no history", async () => {
    authed = false;
    useExamSessionStore.setState({ score: SCORE });
    renderAt("/learn/exam-prep/results");
    expect(screen.getByText("Sign in to save your scores")).toBeTruthy();
    await waitFor(() => expect(fetchPrediction).toHaveBeenCalled());
    expect(fetchAttempts).not.toHaveBeenCalled();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
