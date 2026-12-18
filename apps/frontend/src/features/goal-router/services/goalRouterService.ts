/**
 * @file services/goalRouterService.ts
 * @description Goal-router decision and preview API service (Epic 30 / Stories
 * 30-3, 30-4; Epic 35 / Story 35-14).
 *
 * Registered commit path: `POST /v1/goal-router/decisions` (RequireAuthGuard,
 * route constant `ROUTE_PATTERNS.goalRouterDecisions`). The service sends only
 * the raw answers; the server recomputes the matrix and returns the
 * authoritative decision. Guests never call this service from a guest commit;
 * the sign-in handoff calls `persistGuestGoalChoice`, which uses the same
 * submit and clears the device-local key only after a successful response.
 *
 * Read-only preview path: `GET /v1/goal-router/preview` (public, route
 * constant `ROUTE_PATTERNS.goalRouterPreview`). Returns
 * `LoopPreviewResponse { standardHsk, fastCasual }`; it never commits and
 * never writes learner state. This is the ONLY goal-router module that calls
 * `apiClient`.
 */
import {
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  GOAL_OBJECTIVES,
  ROUTE_PATTERNS,
} from "@mandarin/shared-constants";
import type {
  GoalAnswers,
  GoalDecisionResponse,
  LoopPreviewResponse,
} from "@mandarin/shared-types";
import { API_CONFIG } from "config";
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

/**
 * Fetch the read-only loop previews (`GET /v1/goal-router/preview`).
 *
 * Public, read-only: guests may read it and it never writes (`PhaseGate.track`
 * and `LearnerTrackHistory` stay untouched). The server returns a null slot
 * when a provider is not built yet — the caller renders an honest `Empty`
 * rather than inventing a sample.
 *
 * Fail-fast: short sync timeout and no automatic network-error retry so the
 * preview step surfaces its error Alert promptly (same pattern as
 * `studyQueueService`).
 */
export async function fetchLoopPreviews(): Promise<LoopPreviewResponse> {
  const response = await apiClient.get<LoopPreviewResponse>(ROUTE_PATTERNS.goalRouterPreview, {
    timeout: API_CONFIG.timeouts.sync,
    _skipRetry: true,
  });
  return response.data;
}
