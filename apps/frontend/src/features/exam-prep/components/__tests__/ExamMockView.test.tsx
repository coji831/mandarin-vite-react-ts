/**
 * ExamMockView.test.tsx — Epic 46 / Story 46-7. Mock states: default (keyboard-operable radios, Next primary),
 * last item (Submit), listening (Play audio, no answer text shown), time-up (locked, live-region announcement),
 * offline (Submit disabled, answers kept, reason in text), submit error with retry.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MOCK } from "../../__fixtures__/examFixtures";
import { ExamMockView } from "../ExamMockView";
import { examAnnouncement } from "../examLogic";
import type { ExamMockViewProps } from "../ExamMockView";

function renderView(overrides: Partial<ExamMockViewProps> = {}) {
  const props: ExamMockViewProps = {
    item: MOCK.items[0],
    index: 0,
    total: 2,
    answeredCount: 0,
    selectedOptionId: null,
    timeUp: false,
    online: true,
    isLast: false,
    submitStatus: "idle",
    submitDisabled: false,
    onSelect: vi.fn(),
    onNext: vi.fn(),
    onBack: vi.fn(),
    onSubmit: vi.fn(),
    onPlayAudio: vi.fn(),
    ...overrides,
  };
  return { ...render(<ExamMockView {...props} />), props };
}

describe("ExamMockView", () => {
  it("default: the prompt, radio choices, Back disabled on the first item and one primary Next", () => {
    const { container, props } = renderView();
    expect(screen.getByText("你好")).toBeTruthy();
    expect(screen.getByText("Question 1 of 2. 0 answered.")).toBeTruthy();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    fireEvent.click(screen.getByLabelText("goodbye"));
    expect(props.onSelect).toHaveBeenCalledWith("b");
    expect((screen.getByRole("button", { name: "Back" }) as HTMLButtonElement).disabled).toBe(true);
    expect(container.querySelectorAll(".sp-btn-primary")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(props.onNext).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Submit" })).toBeNull();
  });

  it("the selected answer is checked", () => {
    renderView({ selectedOptionId: "a" });
    expect((screen.getByLabelText("hello") as HTMLInputElement).checked).toBe(true);
  });

  it("last item: Submit replaces Next and Back goes back", () => {
    const { props } = renderView({ item: MOCK.items[1], index: 1, isLast: true });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it("listening: a Play audio button and no prompt text", () => {
    const { props } = renderView({ item: MOCK.items[1], index: 1 });
    expect(screen.queryByText("谢谢")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Play audio" }));
    expect(props.onPlayAudio).toHaveBeenCalledWith("谢谢");
  });

  it("time up: choices lock, Submit is offered and the live region announces it", () => {
    renderView({ timeUp: true });
    expect((screen.getByLabelText("hello") as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Submit" })).toBeTruthy();
    expect(screen.getByTestId("exam-live-region").textContent).toBe(
      "Time is up. Submitting your answers.",
    );
  });

  it("offline: Submit is disabled, the reason is text, answers stay selected", () => {
    renderView({ online: false, isLast: true, selectedOptionId: "a", submitDisabled: true });
    expect((screen.getByRole("button", { name: "Submit" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect((screen.getByLabelText("hello") as HTMLInputElement).checked).toBe(true);
  });

  it("submit error: an alert with a retry that submits again", () => {
    const { props } = renderView({ submitStatus: "error", isLast: true });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it("examAnnouncement covers each announced state", () => {
    expect(examAnnouncement(false, "idle", true)).toBe("");
    expect(examAnnouncement(true, "idle", false)).toMatch(/reconnect/);
    expect(examAnnouncement(true, "submitting", true)).toBe("Submitting your answers.");
    expect(examAnnouncement(false, "error", true)).toMatch(/could not be submitted/);
  });
});
