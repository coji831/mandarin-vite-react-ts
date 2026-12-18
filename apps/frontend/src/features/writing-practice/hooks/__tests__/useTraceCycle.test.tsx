/**
 * @file useTraceCycle.test.tsx
 * @description Hook tests for the trace cycle and grade call (Story 36-3): step order,
 * display-only strokes, grade POST with mode guided_trace, failure keeps the grade step.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import { useTraceCycle } from "../useTraceCycle";

const RATE_URL = "http://localhost:3001/api/v1/study/handwriting/rate";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function toGrade(result: { current: ReturnType<typeof useTraceCycle> }) {
  act(() => result.current.advance());
  act(() => result.current.advance());
  act(() => result.current.advance());
}

describe("useTraceCycle", () => {
  it("walks watch, trace, reveal, grade and stops at grade", () => {
    const { result } = renderHook(() => useTraceCycle("我"));
    expect(result.current.step).toBe("watch");
    act(() => result.current.advance());
    expect(result.current.step).toBe("trace");
    act(() => result.current.advance());
    expect(result.current.step).toBe("reveal");
    act(() => result.current.advance());
    expect(result.current.step).toBe("grade");
    act(() => result.current.advance());
    expect(result.current.step).toBe("grade");
  });

  it("records freehand strokes and clears them", () => {
    const { result } = renderHook(() => useTraceCycle("我"));
    act(() => result.current.beginStroke({ x: 1, y: 1 }));
    act(() => result.current.extendStroke({ x: 2, y: 2 }));
    act(() => result.current.endStroke());
    expect(result.current.strokes).toEqual([
      [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
      ],
    ]);
    act(() => result.current.clearStrokes());
    expect(result.current.strokes).toEqual([]);
  });

  it("submits the self-grade with mode guided_trace and finishes done", async () => {
    let body: unknown;
    server.use(
      http.post(RATE_URL, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ok: true });
      }),
    );
    const { result } = renderHook(() => useTraceCycle("你"));
    toGrade(result);
    await act(() => result.current.submitGrade("needs_practice"));
    expect(body).toEqual({
      itemType: "character",
      itemId: "你",
      mode: "guided_trace",
      self_grade: "needs_practice",
    });
    expect(result.current.status).toBe("done");
  });

  it("keeps the grade step with an error when the POST fails", async () => {
    server.use(http.post(RATE_URL, () => HttpResponse.json({ code: "X" }, { status: 422 })));
    const { result } = renderHook(() => useTraceCycle("你"));
    toGrade(result);
    await act(() => result.current.submitGrade("got_it"));
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.step).toBe("grade");
    expect(result.current.errorMessage).toMatch(/writing subset/);
  });
});
