/**
 * @file features/first-visit/components/__tests__/GuestToday.test.tsx
 * @description Story 52-5 integration: guest Today on `/`. `today-guest` offers the sample; a finished sample on the device
 *   shows `today-guest-done`; a record marked for another account is ignored; no listening practice path.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GUEST_SAMPLE_KEY } from "../../services/guestSampleStorage";
import { GuestToday } from "../GuestToday";

function renderToday() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<GuestToday />} />
        <Route path="/session" element={<div>Sample</div>} />
        <Route path="/auth/register" element={<div>Register</div>} />
        <Route path="/auth/login" element={<div>Login</div>} />
        <Route path="/read" element={<div>Read page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GuestToday", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("offers the sample before it is finished", () => {
    renderToday();
    expect(screen.getByRole("heading", { name: "Today" })).toBeInTheDocument();
    expect(screen.getByText("Learn a few words now. No account needed.")).toBeInTheDocument();
    expect(screen.getByText("Sample: 2 minutes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try it" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "I have an account" })).toBeInTheDocument();
  });

  it("opens the sample from Try it", () => {
    renderToday();
    fireEvent.click(screen.getByRole("button", { name: "Try it" }));
    expect(screen.getByText("Sample")).toBeInTheDocument();
  });

  it("shows the done state once the sample is finished on this device", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({ word: "茶", rating: "good", doneAt: "2026-12-28T10:00:00.000Z" }),
    );
    renderToday();
    expect(screen.getByText("Sample done: 1 word · 1 story")).toBeInTheDocument();
    expect(screen.getByText("Kept on this device only")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try it" })).toBeNull();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Read something" }));
    expect(screen.getByText("Read page")).toBeInTheDocument();
  });

  it("keeps the done state for a sample from an earlier day", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({ word: "茶", rating: null, doneAt: "2026-01-02T08:00:00.000Z" }),
    );
    renderToday();
    expect(screen.getByText("Sample done: 1 word · 1 story")).toBeInTheDocument();
  });

  it("ignores a record marked for another account and offers the sample", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({
        word: "茶",
        rating: "good",
        doneAt: "2026-12-28T10:00:00.000Z",
        userId: "u-1",
      }),
    );
    renderToday();
    expect(screen.getByRole("button", { name: "Try it" })).toBeInTheDocument();
  });

  it("has no path to listening practice", () => {
    const { container } = renderToday();
    expect(container.querySelector('a[href*="tone"]')).toBeNull();
    expect(screen.queryByRole("button", { name: /listening/i })).toBeNull();
  });
});
