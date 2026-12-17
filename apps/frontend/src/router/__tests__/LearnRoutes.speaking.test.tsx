/**
 * @file router/__tests__/LearnRoutes.speaking.test.tsx
 * @description Route tests for `/learn/speaking` (Epic 31 Story 31-7): the
 * path constant is exposed, the route renders SpeakingPage for guest and
 * registered visitors with no guard and no redirect (A25), and the `?format=`
 * query (default absent → shadowing, `?format=read-aloud` → A2) reaches the
 * page container untouched.
 */
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { learn_speaking } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { Route, Routes } from "react-router-dom";
import { LearnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/speaking/SpeakingPage", async () => {
  const { useLocation } = await import("react-router-dom");
  return {
    SpeakingPage: () => {
      const location = useLocation();
      return <div>SpeakingPage page{location.search}</div>;
    },
  };
});

vi.mock("../../pages/learn/foundations/FoundationsPage", () => ({
  FoundationsPage: () => <div>FoundationsPage stub</div>,
}));

function renderAtSpeaking(route: string, auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/*" element={<LearnRoutes />} />
    </Routes>,
    { route, auth },
  );
}

describe("LearnRoutes — /learn/speaking", () => {
  it("exposes the approved route constant", () => {
    expect(learn_speaking).toBe("/learn/speaking");
  });

  it.each([
    { label: "guest", auth: { isAuthenticated: false, user: null } },
    { label: "registered", auth: { isAuthenticated: true } },
  ] as { label: string; auth: Partial<AuthContextValue> }[])(
    "renders SpeakingPage for a $label visitor (no guard, no redirect)",
    ({ auth }) => {
      renderAtSpeaking("/learn/speaking", auth);

      expect(screen.getByText("SpeakingPage page")).toBeInTheDocument();
      expect(screen.queryByText("FoundationsPage stub")).not.toBeInTheDocument();
    },
  );

  it("keeps ?format=read-aloud on the route for the surface (default has no format param)", () => {
    renderAtSpeaking("/learn/speaking?format=read-aloud", { isAuthenticated: false, user: null });

    expect(screen.getByText("SpeakingPage page?format=read-aloud")).toBeInTheDocument();
  });
});
