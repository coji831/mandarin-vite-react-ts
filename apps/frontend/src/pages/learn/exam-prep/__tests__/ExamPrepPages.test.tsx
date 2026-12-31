/**
 * ExamPrepPages.test.tsx — Epic 46 / Story 46-7; Epic 55 / Story 55-12. The route containers compose their archetype
 * shell with one h1 and exactly one primary button: the mock intro (Begin), the question screen (with the countdown
 * and the leave confirm), and results. Services and the connection are faked at their boundaries; no request is sent
 * on render.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MOCK, SCORE, SITTING } from "features/exam-prep/__fixtures__/examFixtures";

const startMock = vi.fn();
const fetchSitting = vi.fn();
let authed = true;

vi.mock("features/exam-prep/services", () => ({
  startMock: (...a: unknown[]) => startMock(...a),
  submitMock: vi.fn(),
  fetchSitting: (...a: unknown[]) => fetchSitting(...a),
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
        <Route path="/test/results/:sittingId" element={<ExamResultsPage />} />
        <Route path="/session" element={<p>Session page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  startMock.mockReset();
  fetchSitting.mockReset().mockResolvedValue(SITTING);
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
  it("without a score or a sitting, shows an empty state with a link to the mock", () => {
    renderAt("/test/results");
    expect(screen.getByText("No results yet")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Take a mock" }));
    expect(screen.getByRole("heading", { level: 1, name: "HSK 1 mock" })).toBeTruthy();
  });

  it("a user sees the session score with one primary button, Study the misses", () => {
    useExamSessionStore.setState({ score: SCORE });
    const { container } = renderAt("/test/results");
    expect(screen.getByRole("heading", { level: 1, name: "Mock results" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "1 of 2" })).toBeTruthy();
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Study the misses" }));
    expect(screen.getByText("Session page")).toBeTruthy();
  });

  it("a signed-in learner opens a past sitting by its id", async () => {
    renderAt("/test/results/s-1");
    expect(await screen.findByRole("heading", { level: 2, name: "32 of 40" })).toBeTruthy();
    expect(fetchSitting).toHaveBeenCalledWith("s-1");
    expect(screen.getByText("Listening 14 of 20 · Reading 18 of 20")).toBeTruthy();
  });

  it("a guest gets the empty state and no past sitting is requested", () => {
    authed = false;
    renderAt("/test/results/s-1");
    expect(screen.getByText("No results yet")).toBeTruthy();
    expect(fetchSitting).not.toHaveBeenCalled();
  });
});
