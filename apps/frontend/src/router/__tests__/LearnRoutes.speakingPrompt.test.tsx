/**
 * @file router/__tests__/LearnRoutes.speakingPrompt.test.tsx
 * @description Route test for `/learn/speaking-prompt` (Epic 37 Story 37-6):
 * the constant, the unguarded render for guest and signed-in visitors, and the
 * detail archetype shell with exactly one h1.
 */
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { AuthContextValue } from "features/auth";
import { learn_speaking_prompt } from "shared/constants";
import { server } from "src/mocks/server";
import { renderWithProviders } from "src/test-utils";
import { LearnRoutes } from "../LearnRoutes";

vi.mock("../../pages/learn/foundations/FoundationsPage", () => ({
  FoundationsPage: () => <div>FoundationsPage stub</div>,
}));

beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderAt(auth: Partial<AuthContextValue>) {
  return renderWithProviders(
    <Routes>
      <Route path="/learn/*" element={<LearnRoutes />} />
    </Routes>,
    { route: "/learn/speaking-prompt", auth },
  );
}

describe("LearnRoutes - /learn/speaking-prompt", () => {
  it("exposes the route constant", () => {
    expect(learn_speaking_prompt).toBe("/learn/speaking-prompt");
  });

  it.each([
    { label: "guest", auth: { isAuthenticated: false, user: null } },
    { label: "registered", auth: { isAuthenticated: true } },
  ] as { label: string; auth: Partial<AuthContextValue> }[])(
    "renders the prompt page in the detail archetype for a $label",
    ({ auth }) => {
      const { container } = renderAt(auth);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        screen.getByRole("heading", { level: 1, name: "15-minute speaking prompt" }),
      ).toBeInTheDocument();
      expect(container.querySelector(".page-shell--detail")).not.toBeNull();
      expect(screen.getByRole("timer")).toHaveTextContent("15:00");
    },
  );
});
