/**
 * CountdownTimer.test.tsx — Epic 46 / Story 46-7. The generalised display: value in, state word out, never colour
 * alone (WCAG 1.4.1). Same thresholds and wording the quiz Timer always had.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CountdownTimer } from "../CountdownTimer";
import { countdownState, countdownText } from "../countdown";

describe("CountdownTimer", () => {
  it("formats M:SS with no state word above the warning threshold", () => {
    render(<CountdownTimer seconds={125} />);
    expect(screen.getByText("2:05")).toBeTruthy();
  });

  it("adds a state word at the warning threshold", () => {
    render(<CountdownTimer seconds={25} />);
    expect(screen.getByText("0:25 left")).toBeTruthy();
  });

  it("adds a stronger state word at the danger threshold", () => {
    const { container } = render(<CountdownTimer seconds={8} />);
    expect(screen.getByText("0:08 left, almost out")).toBeTruthy();
    expect(container.querySelector(".text-error")).toBeTruthy();
  });

  it("shows an explicit time-up state at zero and below", () => {
    const { rerender } = render(<CountdownTimer seconds={0} />);
    expect(screen.getByText("Time's up!")).toBeTruthy();
    rerender(<CountdownTimer seconds={-3} />);
    expect(screen.getByText("Time's up!")).toBeTruthy();
  });

  it("maps thresholds to states", () => {
    expect(countdownState(30)).toBe("running");
    expect(countdownState(29)).toBe("warning");
    expect(countdownState(9)).toBe("danger");
    expect(countdownState(0)).toBe("expired");
    expect(countdownText(60)).toBe("1:00");
  });

  it("passes host class hooks through", () => {
    const { container } = render(
      <CountdownTimer seconds={60} className="quiz-timer" valueClassName="quiz-timer__value" />,
    );
    expect(container.querySelector(".quiz-timer")).toBeTruthy();
    expect(container.querySelector(".quiz-timer__value")).toBeTruthy();
  });
});
