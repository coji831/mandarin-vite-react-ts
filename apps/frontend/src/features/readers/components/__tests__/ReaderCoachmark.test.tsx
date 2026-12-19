/**
 * @file components/__tests__/ReaderCoachmark.test.tsx
 * @description Tests for the first-visit coachmark (Story 39-5, AC8): exact text,
 * the "Dismiss tip" control, hydration gating and persisted dismissal.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useReadingStore, COACHMARK_STORAGE_KEY } from "../../stores";
import { ReaderCoachmark } from "../ReaderCoachmark";

describe("ReaderCoachmark", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useReadingStore.setState({ coachmarkDismissed: false, coachmarkHydrated: true });
  });

  it("shows the exact coachmark text on first visit", () => {
    render(<ReaderCoachmark />);

    expect(screen.getByText("Tap any character for Pinyin & audio")).toBeInTheDocument();
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("is not rendered before the store has hydrated (no flash on reload)", () => {
    useReadingStore.setState({ coachmarkHydrated: false });

    const { container } = render(<ReaderCoachmark />);

    expect(container).toBeEmptyDOMElement();
  });

  it("labels the dismiss control 'Dismiss tip' and hides the tip when pressed", async () => {
    render(<ReaderCoachmark />);

    await userEvent.click(screen.getByRole("button", { name: "Dismiss tip" }));

    expect(screen.queryByText("Tap any character for Pinyin & audio")).not.toBeInTheDocument();
  });

  it("persists only the coachmark flag to storage", async () => {
    render(<ReaderCoachmark />);

    await userEvent.click(screen.getByRole("button", { name: "Dismiss tip" }));

    const stored = JSON.parse(window.localStorage.getItem(COACHMARK_STORAGE_KEY) ?? "{}");
    expect(stored.state).toEqual({ coachmarkDismissed: true });
  });

  it("keeps the dismissal after the component remounts", async () => {
    const { unmount } = render(<ReaderCoachmark />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss tip" }));
    unmount();

    render(<ReaderCoachmark />);

    expect(screen.queryByText("Tap any character for Pinyin & audio")).not.toBeInTheDocument();
  });

  it("keeps the dismissal across a reload (rehydrated from storage)", async () => {
    render(<ReaderCoachmark />);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss tip" }));
    const saved = window.localStorage.getItem(COACHMARK_STORAGE_KEY);

    // Simulate a fresh page load: in-memory state is reset, storage survives.
    // (setState persists too, so the saved value is restored after the reset.)
    useReadingStore.setState({ coachmarkDismissed: false });
    window.localStorage.setItem(COACHMARK_STORAGE_KEY, saved ?? "");
    await useReadingStore.persist.rehydrate();

    expect(useReadingStore.getState().coachmarkDismissed).toBe(true);
    const { container } = render(<ReaderCoachmark />);
    expect(container).toBeEmptyDOMElement();
  });
});
