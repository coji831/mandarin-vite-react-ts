/**
 * @file apps/backend/src/modules/goal-router/types/index.ts
 * @description Public types for the goal-router module (Epic 30 / Story 30-3).
 */
import type { GoalAnswerValidationIssue } from "@mandarin/shared-constants";
import type { GoalDecisionResponse } from "@mandarin/shared-types";

/** Wire shape of the authoritative `POST /v1/goal-router/decisions` response. */
export type GoalDecisionResponseDto = GoalDecisionResponse;

/** Structured validation failure thrown by the service before any write. */
export class GoalAnswersValidationError extends Error {
  constructor(public readonly errors: GoalAnswerValidationIssue[]) {
    super("Invalid goal answers");
    this.name = "GoalAnswersValidationError";
  }
}

/** DI token for the `LoopPreviewProviderMap` seam (Story 35-13). */
export const LOOP_PREVIEW_PROVIDER_MAP = "LOOP_PREVIEW_PROVIDER_MAP" as const;
