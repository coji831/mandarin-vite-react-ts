/**
 * @file features/today/components/__tests__/TodayCarryNotice.test.tsx
 * @description Story 52-6: the carry-failed notice on the signed-in Today screen. A guest sample rating still waiting for the
 *   account shows the notice above the plan card; Try again resends the rating only and clears the notice and the record
 *   on success. Data comes through MSW.
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { server } from "src/mocks/server";
import { TodayView } from "../TodayView";
import { CARRY_FAILED_TITLE } from "../../constants/copy";

vi.mock("features/auth", () => ({ useAuth: () => ({ user: { id: "u-1" } }) }));

const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";
const FOCUS_URL = "http://localhost:3001/api/v1/preferences/focus";
const SESSION_RUN_URL = "http://localhost:3001/api/v1/session/run";
const LOOKUP_PATTERN = /\/v1\/readers\/words\//;
const RESULT_PATTERN = /\/v1\/review\/result$/;
const GUEST_SAMPLE_KEY = "mandarin:guest-sample";

const STEP_LIST = {
  success: true,
  data: {
    steps: [{ kind: "review_due", count: 14, estimateMinutes: 8 }],
    totalEstimateMinutes: 8,
    newWordsLeft: 120,
    dueTomorrow: 10,
    daysSinceLastActivity: 0,
  },
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  localStorage.clear();
});
afterAll(() => server.close());

function renderToday() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <TodayView />
    </MemoryRouter>,
  );
}

function useBaseHandlers(): void {
  server.use(
    http.get(DAILY_STEPS_URL, () => HttpResponse.json(STEP_LIST)),
    http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    http.get(SESSION_RUN_URL, () => HttpResponse.json({ success: true, data: { run: null } })),
  );
}

function waitingRecord(): void {
  localStorage.setItem(
    GUEST_SAMPLE_KEY,
    JSON.stringify({
      word: "茶",
      rating: "good",
      doneAt: "2026-12-28T10:00:00.000Z",
      userId: "u-1",
    }),
  );
}

describe("TodayView carry-failed notice", () => {
  it("shows the notice with Try again while the rating waits for this account", async () => {
    useBaseHandlers();
    waitingRecord();

    renderToday();

    expect(await screen.findByText(CARRY_FAILED_TITLE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("hides the notice when the record is not waiting for this account", async () => {
    useBaseHandlers();
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({
        word: "茶",
        rating: "good",
        doneAt: "2026-12-28T10:00:00.000Z",
        userId: "u-2",
      }),
    );

    renderToday();

    expect(await screen.findByRole("heading", { name: "About 8 minutes" })).toBeInTheDocument();
    expect(screen.queryByText(CARRY_FAILED_TITLE)).toBeNull();
  });

  it("Try again resends the rating only and clears the notice on success", async () => {
    const user = userEvent.setup();
    useBaseHandlers();
    waitingRecord();
    const reviewBodies: unknown[] = [];
    server.use(
      http.get(LOOKUP_PATTERN, () =>
        HttpResponse.json({
          success: true,
          data: {
            glyph: "茶",
            wordId: "w_00001",
            pinyin: "chá",
            toneNumbers: [2],
            gloss: "tea",
            saveDimension: null,
          },
        }),
      ),
      http.post(RESULT_PATTERN, async ({ request }) => {
        reviewBodies.push(await request.json());
        return HttpResponse.json({ success: true, data: {} });
      }),
    );

    renderToday();
    await user.click(await screen.findByRole("button", { name: "Try again" }));

    await waitFor(() => expect(screen.queryByText(CARRY_FAILED_TITLE)).toBeNull());
    expect(reviewBodies).toEqual([
      {
        itemType: "word",
        itemId: "w_00001",
        rating: "good",
        skillDimension: "digital_recognition",
      },
    ]);
    expect(localStorage.getItem(GUEST_SAMPLE_KEY)).toBeNull();
  });
});
