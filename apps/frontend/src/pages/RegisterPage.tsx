/**
 * RegisterPage - Authentication registration page
 * Split from AuthPage during frontend modulith migration
 *
 * Epic 52 / Story 52-4: a newly created account opens `/start` whatever page it
 * came from. Already-authenticated users visiting /auth/register are sent to
 * `location.state.from` (dashboard fallback) and redirected off /auth/*.
 *
 * Navigation has two sources, kept apart so they cannot race: the create-account
 * success (`handleCreated`) navigates to `/start` and marks the create, and the
 * effect owns only the "already authed" visit (`from`, dashboard fallback).
 * `from` is sanitized to same-origin relative paths and forwarded across the
 * Register ⇄ Login switch so `from` survives switching forms.
 */
import { useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { RegisterForm, useAuth } from "../features/auth";
import type { User } from "../features/auth";
import { useGuestSampleCarry } from "../features/first-visit";
import { auth_page, dashboard_page, login_page, start_page } from "shared/constants";
import { PageShell, PageStack } from "shared/components";

/**
 * Sanitize `location.state.from` to a same-origin relative path.
 * Rejects non-relative values (`//host`, `http://…`) and auth paths so we
 * never bounce users back into the auth flow or to an external host.
 */
function resolveFrom(state: unknown): string {
  const candidate = (state as { from?: string } | null)?.from;
  if (
    candidate &&
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !candidate.startsWith(auth_page)
  ) {
    return candidate;
  }
  return dashboard_page;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const from = useMemo(() => resolveFrom(location.state), [location.state]);
  // Set by the create-account success, which runs before the auth state commits.
  const createdRef = useRef(false);
  const carry = useGuestSampleCarry(null);

  // "Already authed" visits go back to `from`. A just-created account is sent to
  // the start screen by `handleCreated`, so this effect skips it.
  useEffect(() => {
    if (isAuthenticated && !createdRef.current) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  // No form flash frame while authed — the effects above own the redirect.
  if (isAuthenticated) return null;

  // Forward `location.state` (carries `from`) so Login can honor it.
  const handleSwitchToLogin = () => navigate(login_page, { state: location.state });

  // A new account carries the guest sample rating before the start screen opens (Epic 52 / 52-6). A failed carry keeps
  // the rating on the device for Today's carry-failed notice; it never blocks the move to `/start`.
  const handleCreated = async (user: User) => {
    createdRef.current = true;
    await carry.send(user.id);
    navigate(start_page, { replace: true });
  };

  return (
    <PageShell archetype="auth">
      <PageStack size="default">
        <RegisterForm
          onSwitchToLogin={handleSwitchToLogin}
          onClose={() => navigate(dashboard_page)}
          onSuccess={handleCreated}
        />
      </PageStack>
    </PageShell>
  );
}
