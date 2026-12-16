/**
 * @file hooks/__tests__/useToneGateLink.test.tsx
 * @description Hook tests for `useToneGateLink` (Epic 31 Story 31-9; moved
 * Epic 30 Story 30.7 link clause): shows the router → gate link only when
 * `GET /v1/tone-gate/status` reports the gate unpassed; a passed status or a
 * failed status read shows no link (no error state, flow untouched).
 */
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { server } from "src/mocks/server";
import { useToneGateLink } from "../useToneGateLink";

const STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("useToneGateLink", () => {
  it("shows the link when the server reports the gate unpassed", async () => {
    server.use(http.get(STATUS_URL, () => HttpResponse.json({ passed: false })));

    const { result } = renderHook(() => useToneGateLink());

    await waitFor(() => expect(result.current.showToneGateLink).toBe(true));
  });

  it("shows no link when the server reports the gate passed", async () => {
    let statusRead = false;
    server.use(
      http.get(STATUS_URL, () => {
        statusRead = true;
        return HttpResponse.json({ passed: true });
      }),
    );

    const { result } = renderHook(() => useToneGateLink());

    await waitFor(() => expect(statusRead).toBe(true));
    expect(result.current.showToneGateLink).toBe(false);
  });

  it("treats a failed status read as no link", async () => {
    let statusRead = false;
    server.use(
      http.get(STATUS_URL, () => {
        statusRead = true;
        return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
      }),
    );

    const { result } = renderHook(() => useToneGateLink());

    await waitFor(() => expect(statusRead).toBe(true));
    expect(result.current.showToneGateLink).toBe(false);
  });
});
