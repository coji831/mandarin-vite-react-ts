/**
 * NotFoundPage — the app's single catch-all surface (`path="*"` in Router.tsx).
 *
 * Rework-proposal §10: an unknown path used to render AppLayout chrome around
 * an empty <Outlet> — a blank frame that reads as a loading failure. The route
 * sits INSIDE AppLayout so the tabs stay (no Menu; Today current unless another tab owns the address) and the visitor is
 * never trapped; this page supplies the missing content.
 *
 * Contract (§10): the message is the page's <h1>; the single way back is the
 * first tab stop in the content region; there is exactly ONE catch-all — no
 * per-feature 404 fallbacks.
 *
 * Anatomy (page-anatomy law): PageShell(not-found measure) → PageStack →
 * PageHeader (h1) → the one full-width CTA (wireframe `#notfound`).
 */
import { Button } from "@coji831/spine-react";
import { Link } from "react-router-dom";
import { useReportNotFound } from "shared/hooks";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { root } from "shared/constants";

export function NotFoundPage() {
  useReportNotFound();
  return (
    <PageShell archetype="not-found">
      <PageStack size="default">
        <PageHeader title="Page not found" />
        <Button asChild variant="primary" className="w-full">
          <Link to={root}>Go to Today</Link>
        </Button>
      </PageStack>
    </PageShell>
  );
}
