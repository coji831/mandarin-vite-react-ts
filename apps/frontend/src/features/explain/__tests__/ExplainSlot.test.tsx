/**
 * ExplainSlot.test.tsx — Epic 42 / Story 42-7. Container tests for the Explain slot: the trigger
 * renders collapsed, the auth guest state reaches the view (guests see report disabled), a subject
 * change resets the explain state, and no network call is made until the trigger is expanded.
 * The explain service is mocked; the view and the hook run for real.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { ExplainResponse } from "@mandarin/shared-types";
import { ExplainSlot } from "../ExplainSlot";

const mockFetchExplain = vi.fn();
const mockSubmitFeedback = vi.fn();
let mockIsAuthenticated = true;

vi.mock("../services/explainService", () => ({
  fetchExplain: (...args: unknown[]) => mockFetchExplain(...args),
  submitExplainFeedback: (...args: unknown[]) => mockSubmitFeedback(...args),
}));

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: mockIsAuthenticated }),
}));

const SUBJECT = { contentId: "我们", kind: "word", level: 1 };
const OTHER_SUBJECT = { contentId: "好", kind: "word", level: 1 };

const OK: ExplainResponse = {
  status: "ok",
  source: "generated",
  body: "we / us",
  truncated: false,
  explainId: "exp-1",
};

const TOGGLE_NAME = /explain this/i;

describe("ExplainSlot", () => {
  beforeEach(() => {
    mockFetchExplain.mockReset();
    mockSubmitFeedback.mockReset();
    mockIsAuthenticated = true;
  });

  it("renders the trigger collapsed and shows no panel", () => {
    render(<ExplainSlot subject={SUBJECT} />);
    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("we / us")).toBeNull();
  });

  it("passes the guest auth state to the view: a guest sees the report affordance disabled", async () => {
    mockIsAuthenticated = false;
    mockFetchExplain.mockResolvedValue(OK);
    render(<ExplainSlot subject={SUBJECT} />);

    fireEvent.click(screen.getByRole("button", { name: TOGGLE_NAME }));
    await waitFor(() => expect(screen.getByText("we / us")).toBeTruthy());

    const report = screen.getByRole("button", { name: "Report a mistake" });
    expect((report as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Sign in to report a mistake.")).toBeTruthy();
    expect(mockSubmitFeedback).not.toHaveBeenCalled();
  });

  it("a subject change resets the explain state and collapses the slot", async () => {
    mockFetchExplain.mockResolvedValue(OK);
    const { rerender } = render(<ExplainSlot subject={SUBJECT} />);

    fireEvent.click(screen.getByRole("button", { name: TOGGLE_NAME }));
    await waitFor(() => expect(screen.getByText("we / us")).toBeTruthy());

    rerender(<ExplainSlot subject={OTHER_SUBJECT} />);

    const toggle = screen.getByRole("button", { name: TOGGLE_NAME });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("we / us")).toBeNull();
    expect(mockFetchExplain).toHaveBeenCalledTimes(1);
  });

  it("makes no network call until the trigger is expanded", () => {
    render(<ExplainSlot subject={SUBJECT} />);
    expect(mockFetchExplain).not.toHaveBeenCalled();
    expect(mockSubmitFeedback).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: TOGGLE_NAME }));
    expect(mockFetchExplain).toHaveBeenCalledTimes(1);
    expect(mockFetchExplain).toHaveBeenCalledWith(SUBJECT);
  });
});
