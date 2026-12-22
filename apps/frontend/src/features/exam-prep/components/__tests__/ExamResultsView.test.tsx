/**
 * ExamResultsView.test.tsx — Epic 46 / Story 46-7. Results states: user (score, text band, prediction, history),
 * guest (session score, info Alert with sign-in, no history), unsaved, prediction/history loading and error, offline.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HISTORY, PREDICTION, SCORE } from "../../__fixtures__/examFixtures";
import { ExamResultsView } from "../ExamResultsView";
import { bandFor } from "../examLogic";
import type { ExamResultsViewProps } from "../ExamResultsView";

function renderView(overrides: Partial<ExamResultsViewProps> = {}) {
  const props: ExamResultsViewProps = {
    score: { ...SCORE, scaledScore: 75, correct: 3, total: 4 },
    isGuest: false,
    offline: false,
    history: HISTORY,
    historyStatus: "ready",
    prediction: PREDICTION,
    predictionStatus: "ready",
    onRetry: vi.fn(),
    onSignIn: vi.fn(),
    ...overrides,
  };
  return { ...render(<ExamResultsView {...props} />), props };
}

describe("ExamResultsView", () => {
  it("user: score with a text band, prediction per part and the history table", () => {
    renderView();
    expect(screen.getByText("Reading score")).toBeTruthy();
    expect(screen.getAllByText("Pass range").length).toBeGreaterThan(0);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("75");
    expect(screen.getByText("Listening: no mock taken yet")).toBeTruthy();
    expect(screen.getByText("Reading: Pass range, predicted 75 out of 100")).toBeTruthy();
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByText("15 of 20")).toBeTruthy();
    expect(screen.queryByText("Sign in to save your scores")).toBeNull();
  });

  it("a score below the threshold says Not yet in words", () => {
    renderView({ score: { ...SCORE, scaledScore: 40 } });
    expect(screen.getAllByText("Not yet").length).toBeGreaterThan(0);
    expect(bandFor(60)).toBe("pass");
    expect(bandFor(59)).toBe("not_yet");
  });

  it("guest: the session score, an info Alert with sign-in, and no history block", () => {
    const { props } = renderView({ isGuest: true, history: [], historyStatus: "ready" });
    expect(screen.getByText("Sign in to save your scores")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("History")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(props.onSignIn).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Reading score")).toBeTruthy();
  });

  it("user with an unsaved attempt sees a warn", () => {
    renderView({ score: { ...SCORE, persistence: { saved: false, retryable: true } } });
    expect(screen.getByText("This attempt was not saved")).toBeTruthy();
  });

  it("history empty: the table's empty state", () => {
    renderView({ history: [] });
    expect(screen.getByText("No mocks yet")).toBeTruthy();
  });

  it("history error: the table's error with retry", () => {
    const { props } = renderView({ historyStatus: "error", history: [] });
    fireEvent.click(screen.getAllByRole("button", { name: /try again|retry/i })[0]);
    expect(props.onRetry).toHaveBeenCalled();
  });

  it("prediction error: an alert with retry", () => {
    const { props } = renderView({ predictionStatus: "error", prediction: null });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("offline: a warn in text and the session score still shows", () => {
    renderView({
      offline: true,
      predictionStatus: "loading",
      prediction: null,
      historyStatus: "loading",
    });
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect(screen.getByText("Reading score")).toBeTruthy();
  });
});
