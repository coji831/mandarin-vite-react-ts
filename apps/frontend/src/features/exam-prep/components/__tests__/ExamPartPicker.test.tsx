/**
 * ExamPartPicker.test.tsx — Epic 46 / Story 46-7. Picker states: default (a Card per authored part, with a level
 * Badge and an open action), loading Skeleton, empty, error with retry, offline warn.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ExamPartPicker } from "../ExamPartPicker";
import type { ExamPartPickerProps } from "../ExamPartPicker";

function renderPicker(overrides: Partial<ExamPartPickerProps> = {}) {
  const props: ExamPartPickerProps = {
    status: "idle",
    parts: ["listening", "reading"],
    level: 1,
    onOpen: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  };
  return { ...render(<ExamPartPicker {...props} />), props };
}

describe("ExamPartPicker", () => {
  it("default: one Card per authored part, each repeatable, opening its own part", () => {
    const { props } = renderPicker();
    expect(screen.getByText("Listening")).toBeTruthy();
    expect(screen.getByText("Reading")).toBeTruthy();
    expect(screen.getAllByText("HSK 1")).toHaveLength(2);
    fireEvent.click(screen.getByText("Reading"));
    expect(props.onOpen).toHaveBeenCalledWith("reading");
    fireEvent.click(screen.getByText("Reading"));
    expect(props.onOpen).toHaveBeenCalledTimes(2);
  });

  it("lists only the parts it is given", () => {
    renderPicker({ parts: ["reading"] });
    expect(screen.queryByText("Listening")).toBeNull();
  });

  it("loading: a status region replaces the cards", () => {
    renderPicker({ status: "loading" });
    expect(screen.getByRole("status", { name: "Preparing your mock" })).toBeTruthy();
    expect(screen.queryByText("Listening")).toBeNull();
  });

  it("empty: an Empty block", () => {
    renderPicker({ status: "empty" });
    expect(screen.getByText("No mock exams yet")).toBeTruthy();
  });

  it("error: an alert with a retry", () => {
    const { props } = renderPicker({ status: "error" });
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("offline: a warn alert in text, cards still shown", () => {
    renderPicker({ status: "offline" });
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    expect(screen.getByText("Listening")).toBeTruthy();
  });
});
