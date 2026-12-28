/**
 * @file features/first-visit/components/__tests__/GuestSample.test.tsx
 * @description Story 52-5 integration: the one-word sample with the real hook and view. Covers the card, the answer with
 *   a rating, Skip this (no rating), the sentence and its meaning, Finish saving once, the summary, Close keeping nothing,
 *   a finished device going to `/`, and no listening practice path.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GUEST_SAMPLE_KEY, readGuestSample } from "../../services/guestSampleStorage";
import { GuestSample } from "../GuestSample";

function renderSample() {
  return render(
    <MemoryRouter initialEntries={["/session"]}>
      <Routes>
        <Route path="/" element={<div>Guest Today</div>} />
        <Route path="/session" element={<GuestSample />} />
        <Route path="/auth/register" element={<div>Register</div>} />
        <Route path="/read" element={<div>Read page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GuestSample", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows the card with no rating saved, then the answer", () => {
    renderSample();
    expect(screen.getByText("茶")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show answer" }));
    expect(screen.getByText("chá · tea")).toBeInTheDocument();
    expect(readGuestSample()).toBeNull();
  });

  it("keeps Good on the record when the learner answers Good", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Show answer" }));
    fireEvent.click(screen.getByRole("button", { name: "Good" }));
    expect(screen.getByText("你喜欢喝茶吗？")).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(readGuestSample()?.rating).toBe("good");
  });

  it("skips the card to the sentence with no rating", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    expect(screen.getByText("你喜欢喝茶吗？")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(readGuestSample()?.rating).toBeNull();
  });

  it("shows the meaning of the sentence on request", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    const toggle = screen.getByRole("button", { name: "Show meaning" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Do you like drinking tea?")).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByText("Do you like drinking tea?")).toBeInTheDocument();
  });

  it("saves once on Finish and shows the summary with the account button", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.getByRole("heading", { name: "Sample done" })).toBeInTheDocument();
    expect(screen.getByText("1 word seen · 1 story read")).toBeInTheDocument();
    expect(localStorage.getItem(GUEST_SAMPLE_KEY)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Keep these: create account" }));
    expect(screen.getByText("Register")).toBeInTheDocument();
  });

  it("returns to guest Today on Back to Today from the summary", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Skip this" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to Today" }));
    expect(screen.getByText("Guest Today")).toBeInTheDocument();
  });

  it("keeps nothing when Close is pressed part way", () => {
    renderSample();
    fireEvent.click(screen.getByRole("button", { name: "Show answer" }));
    fireEvent.click(screen.getByRole("button", { name: "Again" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByText("Guest Today")).toBeInTheDocument();
    expect(localStorage.getItem(GUEST_SAMPLE_KEY)).toBeNull();
  });

  it("sends a device that already finished the sample to guest Today", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({ word: "茶", rating: "again", doneAt: "2026-01-02T08:00:00.000Z" }),
    );
    renderSample();
    expect(screen.getByText("Guest Today")).toBeInTheDocument();
  });

  it("has no path to listening practice", () => {
    const { container } = renderSample();
    expect(container.querySelector('a[href*="tone"]')).toBeNull();
    expect(screen.queryByText(/listening practice/i)).toBeNull();
  });
});
