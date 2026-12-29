/**
 * @file pages/session/SessionPage.tsx
 * @description Route target for `/session` (Epic 51 / Story 51-6; Epic 52 / Story 52-5). A `type` or `filter` in the query
 *   keeps the existing review (`ReviewPage`, linked from `QuizResults`) until epic 57. Bare `/session` is the daily run for
 *   a signed-in learner and the one-word guest sample for a guest. The auth check is the page's own, so a guest never
 *   starts the daily run.
 */
import { useSearchParams } from "react-router-dom";
import { Skeleton } from "@coji831/spine-react";
import { PageShell, PageStack } from "shared/components";
import { SEARCH_PARAMS } from "shared/constants";
import { useAuth } from "../../features/auth";
import { GuestSample } from "../../features/first-visit";
import { SessionRunView } from "../../features/session";
import { ReviewPage } from "../practices/ReviewPage";

export function SessionPage() {
  const [params] = useSearchParams();
  const { isAuthenticated, isLoading, sessionExpired } = useAuth();
  const isReview = params.has(SEARCH_PARAMS.type) || params.has(SEARCH_PARAMS.filter);

  if (isReview) return <ReviewPage />;
  if (isLoading) {
    return (
      <PageShell archetype="detail" as="div" aria-busy="true">
        <PageStack size="default">
          <Skeleton variant="line" width="100%" height="120px" />
        </PageStack>
      </PageShell>
    );
  }
  // An ended sign-in is not a guest: the run stays, so it can offer "Sign in and continue" (51-9).
  return isAuthenticated || sessionExpired ? <SessionRunView /> : <GuestSample />;
}
