/**
 * @file hooks/__tests__/useLoopPreviews.test.ts
 * @description Hook tests for `useLoopPreviews` (Epic 35 / Story 35-14):
 * calls `GET /v1/goal-router/preview`, exposes `{ isLoading, error,
 * standardHsk, fastCasual, retry }`, supports an injectable source, maps a
 * failure to `error` with retry, and never calls anything at module import.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { server } from "src/mocks/server";
import { useLoopPreviews } from "../useLoopPreviews";
import {
  makeBothLoopsResponse,
  makePreviewResponse,
  STANDARD_HSK_PREVIEW,
} from "../../__tests__/loopPreviewFixtures";

const PREVIEW_URL = "http://localhost:3001/api/v1/goal-router/preview";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => server.close());

describe("useLoopPreviews", () => {
  it("calls GET /v1/goal-router/preview on mount and exposes the real provider response", async () => {
    let calls = 0;
    server.use(
      http.get(PREVIEW_URL, () => {
        calls += 1;
        return HttpResponse.json(makePreviewResponse());
      }),
    );

    const { result } = renderHook(() => useLoopPreviews());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toBe(false);
    expect(result.current.standardHsk).toBeNull();
    expect(result.current.fastCasual).toBeNull();

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(calls).toBe(1);
    expect(result.current.error).toBe(false);
    expect(result.current.standardHsk).toEqual(STANDARD_HSK_PREVIEW);
    expect(result.current.fastCasual).toBeNull();
    expect(typeof result.current.retry).toBe("function");
  });

  it("accepts an injectable source for a both-loops fixture provider with no network call", async () => {
    let networkCalls = 0;
    server.use(
      http.get(PREVIEW_URL, () => {
        networkCalls += 1;
        return HttpResponse.json(makePreviewResponse());
      }),
    );

    const source = vi.fn(async () => makeBothLoopsResponse());
    // Nothing happens at module/import time — the request starts from mount.
    expect(source).not.toHaveBeenCalled();

    const { result } = renderHook(() => useLoopPreviews(source));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(source).toHaveBeenCalledTimes(1);
    expect(networkCalls).toBe(0);
    expect(result.current.standardHsk?.track).toBe("standard_hsk");
    expect(result.current.fastCasual?.track).toBe("fast_casual");
  });

  it("maps a failed request to error and retry re-runs the request", async () => {
    let calls = 0;
    server.use(
      http.get(PREVIEW_URL, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(
            { code: "LOAD_FAILED", message: "Failed to load loop preview", requestId: "req-1" },
            { status: 500 },
          );
        }
        return HttpResponse.json(makePreviewResponse());
      }),
    );

    const { result } = renderHook(() => useLoopPreviews());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe(true);
    expect(result.current.standardHsk).toBeNull();
    expect(result.current.fastCasual).toBeNull();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.standardHsk).toEqual(STANDARD_HSK_PREVIEW));

    expect(calls).toBe(2);
    expect(result.current.error).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it("maps null provider slots to null without fabricating a preview", async () => {
    server.use(
      http.get(PREVIEW_URL, () => HttpResponse.json({ standardHsk: null, fastCasual: null })),
    );

    const { result } = renderHook(() => useLoopPreviews());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe(false);
    expect(result.current.standardHsk).toBeNull();
    expect(result.current.fastCasual).toBeNull();
  });
});
