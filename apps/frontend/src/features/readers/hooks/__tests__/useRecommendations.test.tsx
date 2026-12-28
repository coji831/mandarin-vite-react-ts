/**
 * @file hooks/__tests__/useRecommendations.test.tsx
 * @description Tests for the "Next to read" data hook (Epic 39 / Story 39-7): the
 * join of recommendation ids with passage titles, the drop of an id the passage
 * list does not carry, the cap at three, and the hidden states (guest, error).
 */
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { server } from "src/mocks/server";
import { useRecommendations } from "../useRecommendations";

const RECOMMENDATIONS_URL = "http://localhost:3001/api/v1/readers/recommendations";
const PASSAGES_URL = "http://localhost:3001/api/v1/readers/passages";

const USER: User = {
  id: "user-hook",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

const USER_AUTH: AuthContextValue = { ...GUEST_AUTH, user: USER, isAuthenticated: true };

function wrapperFor(auth: AuthContextValue) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
  };
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("useRecommendations", () => {
  it("joins each recommendation with its passage title and HSK level", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () =>
        HttpResponse.json({ data: [{ passageId: "p1", reason: "Uses 2 words you have studied" }] }),
      ),
      http.get(PASSAGES_URL, () =>
        HttpResponse.json({ data: [{ id: "p1", title: "Passage One", hskLevel: 2 }] }),
      ),
    );

    const { result } = renderHook(() => useRecommendations(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.items).toEqual([
      {
        passageId: "p1",
        title: "Passage One",
        hskLevel: 2,
        reason: "Uses 2 words you have studied",
      },
    ]);
  });

  it("drops a recommendation whose passage is not in the passage list", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () =>
        HttpResponse.json({
          data: [
            { passageId: "gone", reason: "Uses 3 words you have studied" },
            { passageId: "p1", reason: "Uses 2 words you have studied" },
          ],
        }),
      ),
      http.get(PASSAGES_URL, () =>
        HttpResponse.json({ data: [{ id: "p1", title: "Passage One", hskLevel: 2 }] }),
      ),
    );

    const { result } = renderHook(() => useRecommendations(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.items.map((item) => item.passageId)).toEqual(["p1"]);
  });

  it("caps the result at three items", async () => {
    const passages = ["a", "b", "c", "d"].map((id) => ({ id, title: `T ${id}`, hskLevel: 1 }));
    server.use(
      http.get(RECOMMENDATIONS_URL, () =>
        HttpResponse.json({
          data: passages.map((p) => ({ passageId: p.id, reason: `r ${p.id}` })),
        }),
      ),
      http.get(PASSAGES_URL, () => HttpResponse.json({ data: passages })),
    );

    const { result } = renderHook(() => useRecommendations(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("populated"));
    expect(result.current.items).toHaveLength(3);
  });

  it("stays hidden for a guest and never requests recommendations", async () => {
    let requests = 0;
    server.use(
      http.get(RECOMMENDATIONS_URL, () => {
        requests += 1;
        return HttpResponse.json({ data: [] });
      }),
    );

    const { result } = renderHook(() => useRecommendations(), {
      wrapper: wrapperFor(GUEST_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("hidden"));
    expect(requests).toBe(0);
  });

  it("is hidden when the passage list fails, even if recommendations resolve", async () => {
    server.use(
      http.get(RECOMMENDATIONS_URL, () =>
        HttpResponse.json({ data: [{ passageId: "p1", reason: "r" }] }),
      ),
      http.get(PASSAGES_URL, () => HttpResponse.json({}, { status: 500 })),
    );

    const { result } = renderHook(() => useRecommendations(), {
      wrapper: wrapperFor(USER_AUTH),
    });

    await waitFor(() => expect(result.current.status).toBe("hidden"));
    expect(result.current.items).toEqual([]);
  });
});
