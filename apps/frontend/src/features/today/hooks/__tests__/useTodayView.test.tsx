/**
 * @file hooks/__tests__/useTodayView.test.tsx
 * @description Integration test for the Today data hook: the step list and the stored focus, both through MSW
 *   (Epic 51 / Story 51-4), the online state and the reload action (Story 51-5).
 */
import { describe, it, expect, beforeAll, afterAll, afterEach, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "src/mocks/server";
import { useTodayView } from "../useTodayView";

const DAILY_STEPS_URL = "http://localhost:3001/api/v1/assistant/daily-steps";
const FOCUS_URL = "http://localhost:3001/api/v1/preferences/focus";
const SESSION_RUN_URL = "http://localhost:3001/api/v1/session/run";
const FIRST_RUN_URL = "http://localhost:3001/api/v1/preferences/first-run";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
beforeEach(() => {
  server.use(
    http.get(SESSION_RUN_URL, () => HttpResponse.json({ success: true, data: { run: null } })),
    http.get(FIRST_RUN_URL, () =>
      HttpResponse.json({ startSkipped: false, toneCheckSkipped: false }),
    ),
  );
});

describe("useTodayView", () => {
  it("loads the step list and the stored focus", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({
          success: true,
          data: {
            steps: [{ kind: "review_due", count: 3, estimateMinutes: 8 }],
            totalEstimateMinutes: 8,
          },
        }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "hsk" } })),
    );

    const { result } = renderHook(() => useTodayView());

    expect(result.current.stepListStatus).toBe("loading");
    await waitFor(() => expect(result.current.stepListStatus).toBe("ready"));
    expect(result.current.stepList?.totalEstimateMinutes).toBe(8);
    await waitFor(() => expect(result.current.focus).toBe("hsk"));
  });

  it("reports a failed step list without a list", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    const { result } = renderHook(() => useTodayView());

    await waitFor(() => expect(result.current.stepListStatus).toBe("failed"));
    expect(result.current.stepList).toBeNull();
  });

  it("saves the focus through the focus hook", async () => {
    let saved: unknown = null;
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({ success: true, data: { steps: [], totalEstimateMinutes: 0 } }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.put(FOCUS_URL, async ({ request }) => {
        saved = await request.json();
        return HttpResponse.json({ success: true, data: { focus: "hsk" } });
      }),
    );

    const { result } = renderHook(() => useTodayView());
    await waitFor(() => expect(result.current.stepListStatus).toBe("ready"));
    await waitFor(() => expect(result.current.focus).toBe("everyday"));

    await act(async () => {
      await result.current.setFocus("hsk");
    });

    expect(saved).toEqual({ focus: "hsk" });
    expect(result.current.focus).toBe("hsk");
  });

  it("reads the skipped steps, and reads them again after a focus is saved", async () => {
    let stored = { startSkipped: true, toneCheckSkipped: true };
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({ success: true, data: { steps: [], totalEstimateMinutes: 0 } }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(FIRST_RUN_URL, () => HttpResponse.json(stored)),
      http.put(FOCUS_URL, () => {
        // The server clears the start skip when a focus is saved; the listening skip stays.
        stored = { startSkipped: false, toneCheckSkipped: true };
        return HttpResponse.json({ success: true, data: { focus: "hsk" } });
      }),
    );

    const { result } = renderHook(() => useTodayView());
    await waitFor(() =>
      expect(result.current.firstRun).toEqual({ startSkipped: true, toneCheckSkipped: true }),
    );

    await act(async () => {
      await result.current.setFocus("hsk");
    });

    expect(result.current.firstRun).toEqual({ startSkipped: false, toneCheckSkipped: true });
  });

  it("reports no skipped steps when the first-run read fails", async () => {
    server.use(
      http.get(DAILY_STEPS_URL, () =>
        HttpResponse.json({ success: true, data: { steps: [], totalEstimateMinutes: 0 } }),
      ),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
      http.get(FIRST_RUN_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
    );

    const { result } = renderHook(() => useTodayView());

    await waitFor(() => expect(result.current.stepListStatus).toBe("ready"));
    expect(result.current.firstRun).toBeNull();
  });

  it("reports the online state from the device", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    server.use(
      http.get(DAILY_STEPS_URL, () => HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    const { result } = renderHook(() => useTodayView());

    expect(result.current.online).toBe(false);
  });

  it("reloads the step list when reloadStepList is called after a failure", async () => {
    let calls = 0;
    server.use(
      http.get(DAILY_STEPS_URL, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ code: "LOAD_ERROR" }, { status: 500 })
          : HttpResponse.json({ success: true, data: { steps: [], totalEstimateMinutes: 0 } });
      }),
      http.get(FOCUS_URL, () => HttpResponse.json({ success: true, data: { focus: "everyday" } })),
    );

    const { result } = renderHook(() => useTodayView());
    await waitFor(() => expect(result.current.stepListStatus).toBe("failed"));

    act(() => result.current.reloadStepList());
    expect(result.current.stepListStatus).toBe("loading");

    await waitFor(() => expect(result.current.stepListStatus).toBe("ready"));
    expect(calls).toBe(2);
  });
});
