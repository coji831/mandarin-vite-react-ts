/**
 * @file apps/backend/src/modules/assistant/types/learner-context.ts
 * @description Learner-context snapshot seam for the assistant (Epic 43 / Story 43-04, AS12/C15). The snapshot is
 *   assembled in-process from closed contracts only: the studied set (`getStudiedSet`, Epic 35), the phase scope
 *   (`PhaseScope`, Epic 42) and the ActivityEvent signal counts (Epic 32). No Epic 44 E.5 route is called. This
 *   file declares no new contract for those inputs; it only combines them.
 */

import { ACTIVITY_EVENT_TYPES, type ActivityEventType } from "@mandarin/shared-types";
import type { PhaseScope } from "../../retrieval/index.js";

/** One ActivityEvent signal: how many events of one taxonomy member the learner has. */
export interface LearnerSignalCount {
  type: ActivityEventType;
  count: number;
}

/**
 * The learner context the model receives with each turn. `studiedItemKeys` is the `${itemType}:${itemId}` set
 * `getStudiedSet` returns, sorted for a stable prompt. `signals` carries exactly one entry per ActivityEvent
 * taxonomy member, in taxonomy order, zero-filled, so a cold-start learner gets the same shape as any other.
 */
export interface LearnerContextSnapshot {
  studiedItemKeys: readonly string[];
  studiedCount: number;
  scope: PhaseScope;
  signals: readonly LearnerSignalCount[];
}

/** Reads the learner's SRS rows as `getStudiedSet` consumes them. Implemented over Prisma by the repository. */
export interface LearnerStudyRowSource {
  listStudyRows(userId: string): Promise<readonly LearnerStudyRow[]>;
}

/** The `getStudiedSet` row shape, as the SRS table stores it. */
export interface LearnerStudyRow {
  itemType: string;
  itemId: string;
  skillDimension?: string | null;
  studyCount: number;
  stabilityDays?: number | null;
  productionSuccessCount?: number;
  productionSessionCount?: number;
}

/**
 * The SRS-row read the learner-context repository delegates to. The study module's `StudyQueueRepository`
 * satisfies it (`findLearnerSrsRows`), so the `srsCardState` query stays in the reviewed study repository.
 */
export interface LearnerSrsRowReader {
  findLearnerSrsRows(userId: string): Promise<readonly LearnerStudyRow[]>;
}

/**
 * The ActivityEvent count read the learner-context repository delegates to. `ActivityService` satisfies it
 * (`countEventsByType`), so the `activityEvent` query stays in the activity module's sole-writer repository.
 */
export interface LearnerActivityCounter {
  countEventsByType(
    userId: string,
    types: readonly string[],
  ): Promise<Array<{ type: string; count: number }>>;
}

/** Reads the learner's phase scope (Epic 42 `PhaseScope`). */
export interface LearnerScopeSource {
  getScope(userId: string): Promise<PhaseScope>;
}

/** Counts the learner's ActivityEvent rows by taxonomy member. Members with no rows may be omitted. */
export interface LearnerSignalSource {
  countEventsByType(userId: string): Promise<Partial<Record<ActivityEventType, number>>>;
}

/** Abstract DI token and contract the turn service depends on to obtain the snapshot for one owner. */
export interface LearnerContextSource {
  build(owner: { userId: string } | { guestKey: string }): Promise<LearnerContextSnapshot>;
}

/** Signal entries in taxonomy order, every count zero. Shared by the empty snapshot and the builder. */
export function zeroLearnerSignals(): LearnerSignalCount[] {
  return ACTIVITY_EVENT_TYPES.map((type) => ({ type, count: 0 }));
}

/**
 * The empty, valid snapshot: no studied items, no scope, zero signals. Used for a guest (no SRS rows exist) and
 * for a registered learner with an empty studied set (cold start). It asserts no progress.
 */
export function emptyLearnerContextSnapshot(): LearnerContextSnapshot {
  return {
    studiedItemKeys: [],
    studiedCount: 0,
    scope: {},
    signals: zeroLearnerSignals(),
  };
}
