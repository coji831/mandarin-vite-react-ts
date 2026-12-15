/**
 * @file services/goalRouterService.ts
 * @description Goal-router decision API service (Epic 30 / Stories 30-3, 30-4).
 *
 * Registered commit path: `POST /v1/goal-router/decisions` (RequireAuthGuard,
 * route constant `ROUTE_PATTERNS.goalRouterDecisions`). The service sends only
 * the raw answers; the server recomputes the matrix and returns the
 * authoritative decision. Guests never call this service from a guest commit;
 * the sign-in handoff calls `persistGuestGoalChoice`, which uses the same
 * submit and clears the device-local key only after a successful response.
 */
import {
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  GOAL_OBJECTIVES,
  ROUTE_PATTERNS,
} from "@mandarin/shared-constants";
import type { GoalAnswers, GoalDecisionResponse } from "@mandarin/shared-types";
import { apiClient } from "shared/api";
import type { GuestGoalChoice } from "../types";
import { clearGuestGoalChoice } from "./goalRouterStorage";

/**
 * Build the wire body for `POST /v1/goal-router/decisions`.
 *
 * `syllabusPreference` is included only for certification (defaulting to the
 * one modelled syllabus, `"2025"` — Q3 option (a)); for everyday / not_sure the
 * field is omitted entirely.
 */
export function buildGoalDecisionRequest(answers: GoalAnswers): GoalAnswers {
  const request: GoalAnswers = {
    objective: answers.objective,
    horizon: answers.horizon,
    handwriting: answers.handwriting,
  };
  if (answers.objective === GOAL_OBJECTIVES.CERTIFICATION) {
    request.syllabusPreference = answers.syllabusPreference ?? DEFAULT_GOAL_ROUTER_SYLLABUS;
  }
  return request;
}

/**
 * Submit goal answers for a registered learner. The response is the server's
 * authoritative decision — callers must not treat the client-computed track as
 * the result.
 */
export async function submitGoalDecision(answers: GoalAnswers): Promise<GoalDecisionResponse> {
  const response = await apiClient.post<GoalDecisionResponse>(
    ROUTE_PATTERNS.goalRouterDecisions,
    buildGoalDecisionRequest(answers),
  );
  return response.data;
}

/**
 * Persist a guest's device-local choice through the router submit (sign-in
 * handoff). The device-local key is cleared only after the server accepts the
 * write; a failed request leaves the guest choice intact for retry.
 */
export async function persistGuestGoalChoice(
  choice: GuestGoalChoice,
): Promise<GoalDecisionResponse> {
  const response = await submitGoalDecision(choice.answers);
  clearGuestGoalChoice();
  return response;
}
