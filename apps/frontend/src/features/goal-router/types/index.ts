/**
 * @file features/goal-router/types/index.ts
 * @description Public types for the goal-router feature (Epic 30 / Stories 30-4, 30-5).
 */
import type {
  GoalAnswers,
  GoalDecisionResponse,
  GoalHorizon,
  GoalObjective,
  GoalSyllabusPreference,
  HandwritingTolerance,
  LearningTrack,
} from "@mandarin/shared-types";

/** The wizard's four steps: three questions plus the preview/confirm step. */
export type GoalRouterStep = 1 | 2 | 3 | 4;

/** The three question answers while the wizard is in progress (null = not chosen). */
export type GoalAnswersDraft = {
  objective: GoalObjective | null;
  horizon: GoalHorizon | null;
  handwriting: HandwritingTolerance | null;
};

/**
 * A guest's session-local choice (Story 30-4, owner-approved Q5 option (a)).
 *
 * Persisted under `pinyinpal.goalRouter.v1` on this device only — never a
 * server learner row. `answers` is the normalized decision input so a later
 * sign-in handoff can persist the same choice through the router submit.
 */
export type GuestGoalChoice = {
  answers: GoalAnswers;
  track: LearningTrack;
  weeklyStudyHours: number;
  syllabusPreference: GoalSyllabusPreference | null;
  goalObjective: GoalObjective;
};

/** Which write path failed, so the step-4 error UI retries the right action. */
export type GoalRouterCommitErrorTarget = "commit" | "handoff";

/** The commit outcome shown in the step-4 controls slot. */
export type GoalRouterOutcome =
  | { kind: "idle" }
  | { kind: "error"; target: GoalRouterCommitErrorTarget }
  | { kind: "guest_saved"; choice: GuestGoalChoice }
  | { kind: "committed"; response: GoalDecisionResponse };
