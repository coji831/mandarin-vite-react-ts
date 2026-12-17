/**
 * @file services/goalRouterStorage.ts
 * @description Guest goal-router choice storage (Epic 30 Story 30-4, Q5 option (a)).
 *
 * A guest has no server learner row, so the guest commit is device-local only:
 * one `localStorage` key (`pinyinpal.goalRouter.v1`) survives a session
 * boundary on the device and is cleared after any successful server write —
 * the sign-in handoff (`persistGuestGoalChoice` in `goalRouterService.ts`) or
 * a normal registered commit (the wizard hook). Reading degrades to `null` on
 * corrupt/absent/unavailable storage; writing lets a storage failure surface
 * so the UI can show its `Failed to save your track` retry state.
 */
import {
  GOAL_ROUTER_SYLLABUSES,
  decideGoal,
  validateGoalAnswers,
} from "@mandarin/shared-constants";
import type { GoalAnswers, GoalSyllabusPreference } from "@mandarin/shared-types";
import type { GuestGoalChoice } from "../types";

/** The one device-local key for a guest's router choice. */
export const GOAL_ROUTER_STORAGE_KEY = "pinyinpal.goalRouter.v1";

/**
 * Narrow the shared matrix's loose `string | null` syllabus to the closed
 * `GoalSyllabusPreference` union in `@mandarin/shared-types`.
 */
export function normalizeSyllabusPreference(
  syllabus: string | null | undefined,
): GoalSyllabusPreference | null {
  return syllabus === GOAL_ROUTER_SYLLABUSES.HSK_2025 ? GOAL_ROUTER_SYLLABUSES.HSK_2025 : null;
}

function normalizeAnswers(answers: unknown): GoalAnswers | null {
  const validated = validateGoalAnswers(answers);
  if (!validated.valid) return null;
  return {
    objective: validated.value.objective,
    horizon: validated.value.horizon,
    handwriting: validated.value.handwriting,
    syllabusPreference: normalizeSyllabusPreference(validated.value.syllabusPreference),
  };
}

/**
 * Build the stored guest choice from raw answers. The shared matrix supplies
 * the derived display fields (`track`, hours, syllabus, objective); this is
 * never a server write and never grants a registered track.
 */
export function buildGuestGoalChoice(answers: GoalAnswers): GuestGoalChoice {
  const normalized = normalizeAnswers(answers);
  if (!normalized) {
    throw new RangeError("Invalid goal answers");
  }
  const decision = decideGoal(normalized);
  return {
    answers: normalized,
    track: decision.track,
    weeklyStudyHours: decision.weeklyStudyHours,
    syllabusPreference: normalizeSyllabusPreference(decision.syllabusPreference),
    goalObjective: decision.goalObjective,
  };
}

/**
 * Read the device-local guest choice. A corrupt, partial, or unreadable value
 * degrades to `null` rather than crashing the wizard.
 */
export function readGuestGoalChoice(): GuestGoalChoice | null {
  try {
    const raw = localStorage.getItem(GOAL_ROUTER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const normalized = normalizeAnswers((parsed as { answers?: unknown }).answers);
    if (!normalized) return null;
    return buildGuestGoalChoice(normalized);
  } catch {
    return null;
  }
}

/**
 * Save a guest's choice locally. Storage failures (private mode, quota) throw
 * so the caller can show the inline error and retry without any network write.
 */
export function saveGuestGoalChoice(answers: GoalAnswers): GuestGoalChoice {
  const choice = buildGuestGoalChoice(answers);
  localStorage.setItem(GOAL_ROUTER_STORAGE_KEY, JSON.stringify(choice));
  return choice;
}

/** Remove the device-local guest choice (after a successful server persistence). */
export function clearGuestGoalChoice(): void {
  try {
    localStorage.removeItem(GOAL_ROUTER_STORAGE_KEY);
  } catch {
    // Storage unavailable — there is nothing to clear.
  }
}
