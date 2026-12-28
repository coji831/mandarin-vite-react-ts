/**
 * DashboardPage
 *
 * The `/` route (Epic 51 / Story 51-4; Epic 52 / Story 52-5). Thin container that owns the page anatomy (PageShell overview
 * measure) and chooses the body by identity:
 * - signed-in learner: `TodayView` (the everyday and HSK Today screens, Epic 51)
 * - guest: `GuestToday` (the sample offer, or the done state once the sample is finished on this device; Epic 52)
 *
 * Rework (§8): the phase-based dashboard sections are no longer rendered on `/`; their components remain in
 * `features/dashboard` until a later cleanup.
 */
import { usePhaseGate } from "shared/hooks";
import { Skeleton } from "@coji831/spine-react";
import { PageLinks, PageShell, PageStack } from "shared/components";
import { start_page, start_tone } from "shared/constants";
import { useAuth } from "features/auth";
import { GuestToday } from "features/first-visit";
import { TodayView } from "features/today";

export { DashboardPage };

const SETUP_LINKS = [
  { label: "Learning goal", to: start_page },
  { label: "Tone check", to: start_tone },
];

function DashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isLoading: phaseLoading } = usePhaseGate();

  if (phaseLoading || authLoading) {
    // Loading skeleton — dims equal final content (D.8: no CLS).
    // A11y: exactly one <h1> even while loading (axe page-has-heading-one).
    return (
      <PageShell
        archetype="overview"
        as="div"
        role="region"
        aria-busy="true"
        aria-label="Loading dashboard"
      >
        <PageStack size="default">
          <h1 className="sr-only">Dashboard</h1>
          <Skeleton variant="custom" width="100%" height="88px" />
          <Skeleton variant="card" height="180px" />
          <Skeleton variant="card" height="120px" />
        </PageStack>
      </PageShell>
    );
  }

  if (isAuthenticated) {
    // The setup links keep /start and /start/tone reachable from `/` (pageReachability gate). They sit below the Today
    // frame and are not part of the wireframe; the difference is recorded in the story doc.
    return (
      <PageShell archetype="overview" as="div">
        <TodayView />
        <PageStack size="default">
          <PageLinks label="Study setup" links={SETUP_LINKS} />
        </PageStack>
      </PageShell>
    );
  }

  return (
    <PageShell archetype="overview" as="div">
      <GuestToday />
    </PageShell>
  );
}
