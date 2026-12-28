/**
 * @file components/__tests__/ReaderRouteNoStrip.test.tsx
 * @description A32 guard (Epic 39 / Story 39-7): the reader route
 * `/read/:passageId` renders no "Next to read" strip and never requests
 * the recommendations endpoint. The strip is Browse-only.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue, type User } from "features/auth";
import { server } from "src/mocks/server";
import { ReadersPage } from "../../../../pages/learn/readers/ReadersPage";

const RECOMMENDATIONS_URL = "http://localhost:3001/api/v1/readers/recommendations";
const PASSAGES_URL = "http://localhost:3001/api/v1/readers/passages";
const PASSAGE_DETAIL_URL = "http://localhost:3001/api/v1/readers/passages/p1";

const USER: User = {
  id: "user-reader",
  email: "learner@example.com",
  displayName: "Learner",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const AUTH: AuthContextValue = {
  user: USER,
  isLoading: false,
  isAuthenticated: true,
  login: async () => {},
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
  logout: async () => {},
  refreshTokens: async () => "token",
};

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("reader route", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders no recommendation strip and never requests recommendations", async () => {
    server.use(http.get(PASSAGES_URL, () => HttpResponse.json({ data: [] })));
    let recommendationRequests = 0;
    let detailRequests = 0;
    server.use(
      http.get(RECOMMENDATIONS_URL, () => {
        recommendationRequests += 1;
        return HttpResponse.json({ data: [{ passageId: "p1", reason: "r" }] });
      }),
      http.get(PASSAGE_DETAIL_URL, () => {
        detailRequests += 1;
        return HttpResponse.json({ code: "INTERNAL_ERROR" }, { status: 500 });
      }),
    );

    render(
      <AuthContext.Provider value={AUTH}>
        <MemoryRouter initialEntries={["/read/p1"]}>
          <Routes>
            <Route path="/read/:passageId" element={<ReadersPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await waitFor(() => expect(detailRequests).toBeGreaterThan(0));
    expect(recommendationRequests).toBe(0);
    expect(screen.queryByRole("heading", { name: "Next to read" })).not.toBeInTheDocument();
  });
});
