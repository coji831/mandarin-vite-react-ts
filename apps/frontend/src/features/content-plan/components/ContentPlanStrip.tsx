/**
 * @file features/content-plan/components/ContentPlanStrip.tsx
 * @description Container for the dashboard content-plan strip (Epic 44 / Story 44-07). Owns the state via
 * `useContentPlan` and the navigation; renders `ContentPlanStripView`. A guest gets nothing (`hidden`).
 */
import { useNavigate } from "react-router-dom";
import { learn_foundations, learn_made_for_you } from "shared/constants";
import { useContentPlan } from "../hooks";
import { ContentPlanStripView } from "./ContentPlanStripView";

export function ContentPlanStrip() {
  const navigate = useNavigate();
  const { status, summary, retry } = useContentPlan();

  if (status === "hidden") return null;

  return (
    <ContentPlanStripView
      state={status}
      summary={summary}
      onRetry={retry}
      onStudy={() => navigate(learn_foundations)}
      onOpenMadeForYou={() => navigate(learn_made_for_you)}
    />
  );
}
