/**
 * QuickTestPages.test.tsx — Epic 55 / Story 55-14. The three quick test screens: the intro loads questions and sends
 * no request before it; a guest reaches the sign-in prompt and sends no submit; a signed-in learner submits all answers
 * and sees the marked count; a failed save keeps the answers and offers a retry. Services and sign-in are faked at
 * their boundaries.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const fetchQuickTestQuestions = vi.fn();
const submitQuickTest = vi.fn();
let authed = true;
let online = true;

vi.mock("features/quick-test/services", async (importOriginal) => ({
  ...(await importOriginal<typeof import("features/quick-test/services")>()),
  fetchQuickTestQuestions: (...a: unknown[]) => fetchQuickTestQuestions(...a),
  submitQuickTest: (...a: unknown[]) => submitQuickTest(...a),
}));
vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: authed, isLoading: false }),
}));
vi.mock("features/audio-first", () => ({
  useOnlineStatus: () => online,
}));

import { useQuickTestStore } from "features/quick-test";
import { QuickTestIntroPage } from "../QuickTestIntroPage";
import { QuickTestQuestionPage } from "../QuickTestQuestionPage";
import { QuickTestResultPage } from "../QuickTestResultPage";

const QUESTIONS = [
  {
    id: "q1",
    position: 1,
    chinese: "茶",
    pinyin: "chá",
    options: [
      { id: "a1", meaning: "tea" },
      { id: "a2", meaning: "water" },
    ],
  },
  {
    id: "q2",
    position: 2,
    chinese: "水",
    pinyin: "shuǐ",
    options: [
      { id: "b1", meaning: "water" },
      { id: "b2", meaning: "rice" },
    ],
  },
];

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/hsk" element={<p>HSK page</p>} />
        <Route path="/auth/login" element={<p>Login page</p>} />
        <Route path="/hsk/quick-test" element={<QuickTestIntroPage />} />
        <Route path="/hsk/quick-test/question" element={<QuickTestQuestionPage />} />
        <Route path="/hsk/quick-test/result" element={<QuickTestResultPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  fetchQuickTestQuestions.mockReset().mockResolvedValue(QUESTIONS);
  submitQuickTest.mockReset();
  authed = true;
  online = true;
  useQuickTestStore.getState().reset();
});

describe("QuickTestIntroPage", () => {
  it("shows the intro copy and enables Begin once the questions load", async () => {
    renderAt("/hsk/quick-test");
    expect(screen.getByText(/10 questions, about 3 minutes/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
  });

  it("shows an error with a retry when the questions do not load", async () => {
    fetchQuickTestQuestions
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(QUESTIONS);
    renderAt("/hsk/quick-test");
    expect(await screen.findByText("The quick test could not load.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
  });
});

describe("QuickTestQuestionPage", () => {
  it("without questions, returns to the intro", () => {
    renderAt("/hsk/quick-test/question");
    expect(screen.getByText(/10 questions, about 3 minutes/)).toBeTruthy();
  });

  it("moves through the steps and labels the last one See result", async () => {
    renderAt("/hsk/quick-test");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    expect(screen.getByText("Step 1 of 2")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByLabelText("tea"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 2")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("water"));
    expect(screen.getByRole("button", { name: "See result" })).toBeTruthy();
  });
});

describe("QuickTestResultPage", () => {
  it("a signed-in learner submits every answer and sees the marked count with a link to Progress", async () => {
    submitQuickTest.mockResolvedValue({ submitId: "s1", total: 2, markedWordIds: ["w1"] });
    renderAt("/hsk/quick-test");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    fireEvent.click(screen.getByLabelText("tea"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByLabelText("water"));
    fireEvent.click(screen.getByRole("button", { name: "See result" }));
    expect(await screen.findByRole("heading", { level: 1, name: "1 of 2" })).toBeTruthy();
    expect(screen.getByText("1 word marked as known. You can undo this in Progress.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Undo in Progress" })).toBeTruthy();
    expect(submitQuickTest).toHaveBeenCalledWith([
      { questionId: "q1", optionId: "a1" },
      { questionId: "q2", optionId: "b1" },
    ]);
  });

  it("a guest reaches the sign-in prompt and no submit is sent", async () => {
    authed = false;
    renderAt("/hsk/quick-test");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    fireEvent.click(screen.getByLabelText("tea"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByLabelText("water"));
    fireEvent.click(screen.getByRole("button", { name: "See result" }));
    expect(await screen.findByText("Sign in to see your result.")).toBeTruthy();
    expect(submitQuickTest).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Login page")).toBeTruthy();
  });

  it("a failed save keeps the answers and the retry submits again", async () => {
    submitQuickTest
      .mockRejectedValueOnce(new Error("save"))
      .mockResolvedValueOnce({ submitId: "s1", total: 2, markedWordIds: [] });
    renderAt("/hsk/quick-test");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Begin" })).toHaveProperty("disabled", false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    fireEvent.click(screen.getByLabelText("tea"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByLabelText("water"));
    fireEvent.click(screen.getByRole("button", { name: "See result" }));
    expect(
      await screen.findByText("We could not save your result. Your answers are kept."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No words were marked as known this time.")).toBeTruthy();
    expect(submitQuickTest).toHaveBeenCalledTimes(2);
  });
});
