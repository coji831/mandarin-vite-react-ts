/**
 * @file pages/learn/goal-router/GoalRouterPage.tsx
 * @description Thin route container for `/learn/goal-router` (Epic 30 Story
 * 30-5). The wizard surface, state and services live in `features/goal-router`;
 * this page is the route target only. No guard: the router is reachable by
 * guest and registered learners (owner decision Q10 — sequencing only).
 */
import { GoalRouterWizard } from "features/goal-router";

export function GoalRouterPage() {
  return <GoalRouterWizard />;
}
