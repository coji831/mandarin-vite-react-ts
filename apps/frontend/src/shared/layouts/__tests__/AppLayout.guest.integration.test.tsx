/**
 * @file shared/layouts/__tests__/AppLayout.guest.integration.test.tsx
 * @description Integration test (Testing Trophy, INTEGRATION tier) — the guest
 * shell end-to-end. The real `usePhaseGate` hook would fetch
 * `GET /v1/progression/phase-gate` through `apiClient`; MSW serves the ACTUAL
 * calibrated guest gate — `createGuestPhaseGate()` → `{currentPhase: 1,
 * isGuest: true}` — imported from `@mandarin/shared-constants` (the single
 * source of truth).
 *
 * Story 25-3 / A25 inverted this file: a guest at `/library/grammar` sees the page
 * and unimpeded tabs. The gate handler is kept ON PURPOSE — the shell no
 * longer reads it for navigation, so if a phase wall (route or nav) ever comes
 * back it will read this Phase-1 gate, lock Phase-2+ items, and fail here.
 * Guest state lives on the Browse dashboard, never in this layout.
 *
 * Story 33-7: consent is seeded `denied` here — this file proves the guest
 * shell, not the consent banner (which is covered in AppLayout.test.tsx).
 */
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createGuestPhaseGate } from "@mandarin/shared-constants";
import { TABS } from "shared/constants";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "shared/errors";
import { server } from "src/mocks/server";
import { renderWithProviders } from "src/test-utils";
import { AppLayout } from "../AppLayout";

const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "denied");
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

function renderGuestShell() {
  renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="*" element={<div>page content</div>} />
      </Route>
    </Routes>,
    { route: "/library/grammar", auth: { isAuthenticated: false, user: null } },
  );
}

function expectEveryTabEnabled() {
  // Desktop width here: the rail is the navigation in the accessibility tree.
  const nav = screen.getByRole("navigation", { name: "Main navigation" });
  for (const tab of TABS) {
    const link = within(nav).getByRole("link", { name: tab.label });
    expect(link).toHaveAttribute("href", tab.path);
    expect(link).not.toHaveAttribute("aria-disabled");
    expect(link).not.toHaveAttribute("tabindex");
  }
}

describe("AppLayout — guest shell (A25: no phase wall)", () => {
  it("renders the guest page and an unimpeded tabs at /library/grammar", async () => {
    // Serve the ACTUAL calibrated guest gate from the shared source of truth.
    server.use(http.get(PHASE_GATE_URL, () => HttpResponse.json(createGuestPhaseGate())));

    renderGuestShell();

    // The routed page renders for a Phase-1 guest — no gate screen, no redirect.
    await waitFor(() => expect(screen.getByText("page content")).toBeInTheDocument());
    expectEveryTabEnabled();
  });

  it("renders the same unimpeded shell when the phase-gate fetch fails", async () => {
    // Backend unavailable → irrelevant now: navigation reads no gate at all.
    server.use(http.get(PHASE_GATE_URL, () => HttpResponse.error()));

    renderGuestShell();

    await waitFor(() => expect(screen.getByText("page content")).toBeInTheDocument());
    expectEveryTabEnabled();
  });
});
