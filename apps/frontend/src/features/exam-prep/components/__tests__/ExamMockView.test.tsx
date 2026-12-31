/**
 * ExamMockView.test.tsx — Epic 46 / Story 46-7; Epic 55 / Story 55-12. The question body: the 40-item progress
 * copy, the countdown, "Can't listen now" on listening items, "See results" on the last step, and the leave confirm
 * (a Modal with "Keep going" and "Leave"). Callbacks are faked; no store or request is involved.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MOCK } from "../../__fixtures__/examFixtures";
import { ExamMockView, type ExamMockViewProps } from "../ExamMockView";

function renderView(overrides: Partial<ExamMockViewProps> = {}) {
  const props: ExamMockViewProps = {
    item: MOCK.items[0],
    index: 0,
    total: 40,
    secondsLeft: 1200,
    selectedOptionId: null,
    timeUp: false,
    textOnly: false,
    online: true,
    isLast: false,
    submitStatus: "idle",
    submitDisabled: false,
    leaveOpen: false,
    onSelect: vi.fn(),
    onNext: vi.fn(),
    onSubmit: vi.fn(),
    onPlayAudio: vi.fn(),
    onSwitchToText: vi.fn(),
    onOpenLeave: vi.fn(),
    onKeepGoing: vi.fn(),
    onLeave: vi.fn(),
    ...overrides,
  };
  return { ...render(<ExamMockView {...props} />), props };
}

describe("ExamMockView", () => {
  it("shows the 1 of 40 progress and the countdown from the given seconds", () => {
    renderView({ secondsLeft: 1200 });
    expect(screen.getByText(/Question 1 of 40/)).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Mock progress" })).toBeTruthy();
    expect(screen.getByText("20:00")).toBeTruthy();
  });

  it("offers Play and Can't listen now on a listening item, and skips to text", () => {
    const { props } = renderView();
    fireEvent.click(screen.getByRole("button", { name: "Can't listen now" }));
    expect(props.onSwitchToText).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(props.onPlayAudio).toHaveBeenCalledWith("谢谢");
  });

  it("shows the text prompt in place of audio when textOnly", () => {
    renderView({ textOnly: true });
    expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Can't listen now" })).toBeNull();
    expect(screen.getByText("谢谢")).toBeTruthy();
  });

  it("shows Next before the last step and See results on it", () => {
    const { rerender, props } = renderView();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(props.onNext).toHaveBeenCalledTimes(1);
    rerender(<ExamMockView {...props} isLast />);
    expect(screen.getByRole("button", { name: "See results" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("opens the leave confirm from Close, and Keep going and Leave act on it", () => {
    const { rerender, props } = renderView();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(props.onOpenLeave).toHaveBeenCalledTimes(1);

    rerender(<ExamMockView {...props} leaveOpen />);
    const dialog = screen.getByRole("dialog", { name: "Leave the test?" });
    expect(dialog).toBeTruthy();
    expect(screen.getByText("Your answers so far will be lost.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep going" }));
    expect(props.onKeepGoing).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(props.onLeave).toHaveBeenCalledTimes(1);
  });

  it("disables submit while offline and shows the time-up announcement", () => {
    const { rerender, props } = renderView({ isLast: true, online: false, submitDisabled: true });
    expect(
      (screen.getByRole("button", { name: "See results" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    rerender(<ExamMockView {...props} timeUp online={true} submitDisabled={false} />);
    expect(screen.getByText("Time is up. Submitting your answers.")).toBeTruthy();
  });
});
