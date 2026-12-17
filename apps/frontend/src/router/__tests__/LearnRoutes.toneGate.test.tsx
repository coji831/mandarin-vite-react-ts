/**
 * @file router/__tests__/LearnRoutes.toneGate.test.tsx
 * @description Route tests for `/learn/tone-gate` (Epic 31 Story 31-8): the
 * path constant is exposed, the route renders ToneGatePage for guest and
 * registered visitors with no guard and no redirect (Q10).
 */
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { learn_tone_gate } from "shared/constants";
import { renderWithProviders } from "src/test-utils";
import { LearnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/tone-gate/ToneGatePage", () => ({
  ToneGatePage: () => <div>ToneGatePage page</div>,
}));

vi.mock("../../pages/learn/foundations/FoundationsPage", () => ({
  FoundationsPage: () => <div>FoundationsPage stub</div>,
}));

function renderAtToneGate(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/*" element={<LearnRoutes />} />
    </Routes>,
    { route: "/learn/tone-gate", auth },
  );
}

describe("LearnRoutes — /learn/tone-gate", () => {
  it("exposes the approved route constant", () => {
    expect(learn_tone_gate).toBe("/learn/tone-gate");
  });

  it.each([
    { label: "guest", auth: { isAuthenticated: false, user: null } },
    { label: "registered", auth: { isAuthenticated: true } },
  ] as { label: string; auth: Partial<AuthContextValue> }[])(
    "renders ToneGatePage for a $label visitor (no guard, no redirect)",
    ({ auth }) => {
      renderAtToneGate(auth);

      expect(screen.getByText("ToneGatePage page")).toBeInTheDocument();
      expect(screen.queryByText("FoundationsPage stub")).not.toBeInTheDocument();
    },
  );
});
