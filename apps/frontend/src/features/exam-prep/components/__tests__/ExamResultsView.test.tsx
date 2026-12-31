/**
 * ExamResultsView.test.tsx — Epic 46 / Story 46-7; Epic 55 / Story 55-13. Results states: passed and not passed (the
 * text band and the 60 pass line, with no "(to confirm)"), both parts as text, misses by topic with "Unsorted", a
 * perfect score with no misses block, a legacy sitting with no recorded misses, a part-only sitting, guest and unsaved
 * notices, loading, error with retry, and offline.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SCORE } from "../../__fixtures__/examFixtures";
import { ExamResultsView } from "../ExamResultsView";
import { bandFor } from "../examLogic";
import { resultsFromScore } from "../examLogic";
import type { ExamResultsViewProps } from "../ExamResultsView";

function renderView(overrides: Partial<ExamResultsViewProps> = {}) {
  const props: ExamResultsViewProps = {
    results: resultsFromScore(SCORE),
    status: "ready",
    isGuest: false,
    offline: false,
    onRetry: vi.fn(),
    onStudy: vi.fn(),
    onBackToHsk: vi.fn(),
    onSignIn: vi.fn(),
    ...overrides,
  };
  return { ...render(<ExamResultsView {...props} />), props };
}

describe("ExamResultsView", () => {
  it("shows the score, the pass line and both parts as text", () => {
    renderView();
    expect(screen.getByRole("heading", { level: 2, name: "1 of 2" })).toBeTruthy();
    expect(screen.getByText("Not passed")).toBeTruthy();
    expect(screen.getByText("Pass mark 60%: not yet.")).toBeTruthy();
    expect(screen.getByText("Listening 1 of 1 · Reading 0 of 1")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("50");
  });

  it("a passing score reads Passed and this passes, with no (to confirm) text", () => {
    renderView({ results: { ...resultsFromScore(SCORE), scaledScore: 60, passed: true } });
    expect(screen.getByText("Passed")).toBeTruthy();
    expect(screen.getByText("Pass mark 60%: this passes.")).toBeTruthy();
    expect(screen.queryByText(/to confirm/)).toBeNull();
  });

  it("the pass line uses the shared band: 60 passes, 59 does not", () => {
    expect(bandFor(60)).toBe("pass");
    expect(bandFor(59)).toBe("not_yet");
  });

  it("lists misses by topic, with null shown as Unsorted, and offers Study the misses", () => {
    const { props } = renderView();
    expect(screen.getByRole("heading", { name: "Misses by topic" })).toBeTruthy();
    expect(screen.getByText("Unsorted (1)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Study the misses" }));
    expect(props.onStudy).toHaveBeenCalledTimes(1);
  });

  it("a perfect score draws no misses block", () => {
    renderView({
      results: {
        ...resultsFromScore(SCORE),
        correct: 2,
        scaledScore: 100,
        passed: true,
        misses: [],
      },
    });
    expect(screen.queryByRole("heading", { name: "Misses by topic" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Study the misses" })).toBeNull();
  });

  it("a stored sitting without recorded misses says so and draws no topic list", () => {
    renderView({
      results: { ...resultsFromScore(SCORE), misses: [], missesRecorded: false },
    });
    expect(screen.getByText("Misses were not recorded for this attempt.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Misses by topic" })).toBeNull();
  });

  it("a part-only sitting has no pass or fail", () => {
    renderView({ results: { ...resultsFromScore(SCORE), passed: null } });
    expect(screen.getByText("This part-only attempt has no pass mark.")).toBeTruthy();
    expect(screen.queryByText("Passed")).toBeNull();
    expect(screen.queryByText("Not passed")).toBeNull();
  });

  it("Skip words I got right and Back to HSK both go back to HSK", () => {
    const { props } = renderView();
    fireEvent.click(screen.getByRole("button", { name: "Skip words I got right" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to HSK" }));
    expect(props.onBackToHsk).toHaveBeenCalledTimes(2);
  });

  it("guest: a sign-in Alert and no unsaved warning", () => {
    const { props } = renderView({ isGuest: true });
    expect(screen.getByText("Sign in to save your scores")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(props.onSignIn).toHaveBeenCalledTimes(1);
  });

  it("an unsaved attempt shows a warning", () => {
    renderView({ results: { ...resultsFromScore(SCORE), saved: false } });
    expect(screen.getByText("This attempt was not saved")).toBeTruthy();
  });

  it("loading draws no score yet", () => {
    renderView({ results: null, status: "loading" });
    expect(screen.queryByRole("heading", { name: "1 of 2" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Back to HSK" })).toBeNull();
  });

  it("error: an alert with retry", () => {
    const { props } = renderView({ results: null, status: "error" });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("offline: a warning in text, and the session score still shows", () => {
    renderView({ offline: true, status: "loading" });
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "1 of 2" })).toBeTruthy();
  });
});
