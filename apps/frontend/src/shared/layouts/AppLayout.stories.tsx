/**
 * AppLayout stories
 *
 * Visual stories for the REAL AppLayout (AppTopBar + auth-free SideNav with
 * the five tabs + Outlet), rendered inside MemoryRouter + Routes so nav
 * active states work. The global preview decorator provides the authenticated
 * MockAuthProvider + a default phase-4 MSW handler; guest variants override via
 * decorators.
 *
 * States: authenticated (Today current / no tab current) · collapsed rail · guest ·
 * mobile. A25 / Story 25-3: the shell reads no phase for navigation, so there
 * is no phase-locked shell story — chrome + <Outlet /> only, and guest state
 * lives on the dashboard (guest Today, `features/first-visit`).
 * A lexical lookup is a PEEK, not a route (rework epic-25): HubSheet is mounted
 * by the shell but portals to <body> and renders nothing until a peek is open,
 * so no shell story needs hub content.
 *
 * Story 33-7: these shell stories are not testing the consent banner, so the
 * meta `beforeEach` seeds `mandarin:error-capture-consent:v1 = "denied"` (the
 * banner stays hidden) and cleans the key up when the story unmounts.
 */
import type { Meta, StoryObj, Decorator } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ERROR_CAPTURE_CONSENT_STORAGE_KEY } from "shared/errors";
import { AppLayout } from "./AppLayout";
import { withGuestAuth } from "../../../.storybook/decorators";
import { mswHandlers } from "../../../.storybook/msw-handlers";

/** Args accepted by AppLayout (optional `initialCollapsed` prop). */
type AppLayoutArgs = { initialCollapsed?: boolean };

/** Placeholder content for the AppLayout <Outlet />. */
function PageContent() {
  return (
    <div className="p-xl text-secondary font-md">
      Page content renders in the <code>main</code> area beside the sidebar.
    </div>
  );
}

/**
 * Renders the REAL AppLayout at the given route with the outlet content.
 * Used via the withAppLayoutPath decorator so each story controls the active
 * nav item (and the desktop collapsed-rail initial state).
 */
function AppLayoutShell({
  path,
  initialCollapsed,
  children,
}: {
  path: string;
  initialCollapsed?: boolean;
  children: ReactNode;
}) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppLayout initialCollapsed={initialCollapsed} />}>
          <Route index element={children} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const withAppLayoutPath =
  (path: string, initialCollapsed?: boolean): Decorator<AppLayoutArgs> =>
  (Story) => (
    <AppLayoutShell path={path} initialCollapsed={initialCollapsed}>
      <Story />
    </AppLayoutShell>
  );

const meta: Meta<AppLayoutArgs> = {
  title: "Layouts/AppLayout",
  component: AppLayout,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Root application layout — AppTopBar (Menu) + five tabs (rail above 767px, bottom bar below) + Outlet. Lexical sessions are routed detail pages, not an overlay.",
      },
    },
  },
  beforeEach: () => {
    try {
      localStorage.setItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY, "denied");
    } catch {
      // Storage unavailable — AppLayout degrades to denied (banner hidden).
    }
    return () => {
      try {
        localStorage.removeItem(ERROR_CAPTURE_CONSENT_STORAGE_KEY);
      } catch {
        // Storage unavailable — nothing to clean up.
      }
    };
  },
};

export default meta;
type Story = StoryObj<AppLayoutArgs>;

export const LoggedInDashboard: Story = {
  decorators: [withAppLayoutPath("/")],
  render: () => <PageContent />,
};

export const LoggedInNoTabCurrent: Story = {
  decorators: [withAppLayoutPath("/library/grammar")],
  render: () => <PageContent />,
  parameters: {
    msw: { handlers: [mswHandlers.progression.phaseGate(2)] },
  },
};

/**
 * CollapsedRail — desktop mini-rail (the 22.4 bug scenario). Auth chrome is
 * gone from the rail entirely (account actions live in the top Menu), so there
 * is no oversized button / stray border / overlap.
 */
export const CollapsedRail: Story = {
  decorators: [withAppLayoutPath("/", true)],
  render: () => <PageContent />,
};

/**
 * LoggedOut — guest user: the sidebar renders no auth chrome; the top Menu
 * offers Create account and Sign in. withGuestAuth overrides the global
 * authenticated MockAuthProvider.
 */
export const LoggedOut: Story = {
  decorators: [withGuestAuth, withAppLayoutPath("/")],
  render: () => <PageContent />,
};

export const Mobile: Story = {
  decorators: [withAppLayoutPath("/")],
  render: () => <PageContent />,
  parameters: {
    viewport: { defaultViewport: "mobile2" },
  },
};
