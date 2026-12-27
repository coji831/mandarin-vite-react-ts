/**
 * @file components/__tests__/TodayView.test.tsx
 * @description Integration test for the signed-in Today screen: the everyday and HSK views, the focus toggle, the plan
 *   card and the Start route (Epic 51 / Story 51-4). Data comes through MSW; navigation through a memory router.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { server } from "src/mocks/server";
import { TodayView } from "../TodayView";

const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";
const FOCUS_URL = "http://localhost:3001/api/v1/preferences/focus";

const STEP_LIST = {
  success: true,
  data: {
    steps: [
      { kind: "review_due", count: 14, estimateMinutes: 8 },
      { kind: "new_words", count: 4, estimateMinutes: 4 },
    ],
    totalEstimateMinutes: 12,
  },
};

function renderToday(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<TodayView />} />
        <Route path="/session" element={<h1>Session run</h1>} />
        <Route path="/speak" element={<h1>Speak</h1>} />
        <Route path="/write" element={<h1>Write</h1>} />
        <Route path="/test/mock" element={<h1>Mock exam</h1>} />
        <Route path="/hsk" element={<h1>HSK words</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("TodayView", () => {
  it("shows the everyday view with the plan card and the speaking button", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    expect(await screen.findByRole("heading", { level: 1, name: "Today" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "About 12 minutes" })).toBeInTheDocument();
    expect(screen.getByText("Review 14 words · Learn 4 new words")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practise speaking" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "HSK shortcuts" })).toBeNull();
  });

  it("marks the focus toggle with aria-pressed and switches to the HSK view", async () => {
    const user = userEvent.setup();
    let saved: unknown = null;
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.put(FOCUS_URL, async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({ success: true, data: { focus: "hsk" } });
      }),
    );

    renderToday();
    await screen.findByRole("heading", { name: "About 12 minutes" });
    expect(screen.getByRole("button", { name: "Everyday" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "HSK" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "HSK" })).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByRole("button", { name: "Everyday" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(saved).toEqual({ focus: "hsk" });
    expect(screen.getByRole("heading", { name: "HSK shortcuts" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Practise speaking" })).toBeNull();
  });

  it("links the HSK shortcuts to the existing pages", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "hsk" } })),
    );

    renderToday();
    await screen.findByRole("heading", { name: "HSK shortcuts" });

    await user.click(screen.getByRole("button", { name: "Mock exam" }));
    expect(await screen.findByRole("heading", { name: "Mock exam" })).toBeInTheDocument();
  });

  it("starts the run at /session from the full-width Start", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();
    await screen.findByRole("heading", { name: "About 12 minutes" });

    await user.click(screen.getByRole("button", { name: "Start" }));

    expect(await screen.findByRole("heading", { name: "Session run" })).toBeInTheDocument();
  });

  it("does not draw the plan card when the step list fails (the error screen is story 51-5)", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    renderToday();

    await screen.findByRole("button", { name: "Start" });
    expect(screen.queryByRole("heading", { name: /About|Nothing due/ })).toBeNull();
  });
});
