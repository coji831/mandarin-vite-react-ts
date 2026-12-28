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

  // A new account opens the start screen whatever page it came from (Epic 52 / 52-4).
  const handleCreated = () => {
    createdRef.current = true;
    navigate(start_page, { replace: true });
  };

  return (
    <PageShell archetype="auth">
      <PageStack size="default">
        <RegisterForm onSwitchToLogin={handleSwitchToLogin} onSuccess={handleCreated} />
      </PageStack>
    </PageShell>
  );
}
