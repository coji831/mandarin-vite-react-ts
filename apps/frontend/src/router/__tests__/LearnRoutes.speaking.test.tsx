/**
 * @file router/__tests__/LearnRoutes.speaking.test.tsx
 * @description Route tests for `/speak` (Epic 31 Story 31-7): the
 * path constant is exposed, the route renders SpeakingPage for guest and
 * registered visitors with no guard and no redirect (A25), and the `?format=`
 * query (default absent → shadowing, `?format=read-aloud` → A2) reaches the
 * page container untouched.
 */
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { speak_page } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { Routes } from "react-router-dom";
import { learnRoutes } from "../LearnRoutes";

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
  return renderWithProviders(<Routes>{learnRoutes}</Routes>, { route, auth });
}

describe("learnRoutes — /speak", () => {
  it("exposes the approved route constant", () => {
    expect(speak_page).toBe("/speak");
  });

  it.each([
    { label: "guest", auth: { isAuthenticated: false, user: null } },
    { label: "registered", auth: { isAuthenticated: true } },
  ] as { label: string; auth: Partial<AuthContextValue> }[])(
    "renders SpeakingPage for a $label visitor (no guard, no redirect)",
    ({ auth }) => {
      renderAtSpeaking("/speak", auth);

      expect(screen.getByText("SpeakingPage page")).toBeInTheDocument();
      expect(screen.queryByText("FoundationsPage stub")).not.toBeInTheDocument();
    },
  );

  it("keeps ?format=read-aloud on the route for the surface (default has no format param)", () => {
    renderAtSpeaking("/speak?format=read-aloud", { isAuthenticated: false, user: null });

    expect(screen.getByText("SpeakingPage page?format=read-aloud")).toBeInTheDocument();
  });
});
