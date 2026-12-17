/**
 * withAppLayout — Storybook decorator for full AppLayout context
 *
 * Renders the story inside the production AppLayout (Story 22.4 composition:
 * AppTopBar + auth-free SideNav with the phase-gated Learn group + Outlet +
 * HubModal). Uses MemoryRouter at "/learn/radicals" as default path so nav
 * active states render correctly. AppLayout consumes `usePhaseGate()` — the
 * global preview provides a default phase-4 MSW handler.
 *
 * Story 33-7: page stories wrapped in the real AppLayout are not testing the
 * error-capture consent banner, so the decorator seeds
 * `mandarin:error-capture-consent:v1 = "denied"` before AppLayout reads it
 * (the banner stays hidden).
 *
 * @example
 * // Page story with full app layout
 * export const FullPage: Story = {
 *   decorators: [withAppLayout()],
 *   parameters: { layout: "fullscreen" },
 * };
 *
 * // Page story with custom path
 * export const Dashboard: Story = {
 *   decorators: [withAppLayout("/")],
 *   parameters: { layout: "fullscreen" },
 * };
 */
import type { Decorator } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "../../src/shared/errors";
import { AppLayout } from "../../src/shared/layouts/AppLayout";

/**
 * Decorator factory — wraps story in AppLayout inside MemoryRouter.
 *
 * @param initialPath - URL path for the story (default: "/learn/radicals")
 * @param outletContent - Content for the Outlet (default: the Story itself)
 */
export function withAppLayout(initialPath?: string, outletContent?: ReactNode): Decorator {
  const path = initialPath ?? "/learn/radicals";

  return (Story) => {
    try {
      localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "denied");
    } catch {
      // Storage unavailable — AppLayout degrades to denied (banner hidden).
    }
    return (
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<AppLayout />} path={path}>
            <Route index element={outletContent ?? <Story />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  };
}
