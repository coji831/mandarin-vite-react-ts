/**
 * @file pages/session/SessionPage.tsx
 * @description Route target for `/session` (Epic 51 / Story 51-6). Bare `/session` is the daily run. A request with
 *   `type` or `filter` in the query keeps the existing review (`ReviewPage`, linked from `QuizResults`) until epic 57.
 */
import { useSearchParams } from "react-router-dom";
import { SEARCH_PARAMS } from "shared/constants";
import { SessionRunView } from "../../features/session";
import { ReviewPage } from "../practices/ReviewPage";

export function SessionPage() {
  const [params] = useSearchParams();
  const isReview = params.has(SEARCH_PARAMS.type) || params.has(SEARCH_PARAMS.filter);
  return isReview ? <ReviewPage /> : <SessionRunView />;
}
