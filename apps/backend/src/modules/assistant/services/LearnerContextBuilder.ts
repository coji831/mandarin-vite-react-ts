/**
 * @file apps/backend/src/modules/assistant/services/LearnerContextBuilder.ts
 * @description Builds the learner-context snapshot for one turn (Epic 43 / Story 43-04, AS12/C15). The three
 *   inputs are injected behind interfaces: the studied set goes through the shared `getStudiedSet` (never
 *   redeclared), the scope comes from `PhaseScope`, and the signals are ActivityEvent counts. A guest owner
 *   gets the empty snapshot without any read, because guests have no SRS rows. Nothing here calls an Epic 44
 *   E.5 route.
 */

import { getStudiedSet } from "@mandarin/shared-constants";
import { ACTIVITY_EVENT_TYPES } from "@mandarin/shared-types";
import type { ConversationOwner } from "../types/conversation-memory.js";
import {
  emptyLearnerContextSnapshot,
  type LearnerContextSnapshot,
  type LearnerContextSource,
  type LearnerScopeSource,
  type LearnerSignalCount,
  type LearnerSignalSource,
  type LearnerStudyRowSource,
} from "../types/learner-context.js";

export interface LearnerContextBuilderOptions {
  studyRows: LearnerStudyRowSource;
  scope: LearnerScopeSource;
  signals: LearnerSignalSource;
}

export class LearnerContextBuilder implements LearnerContextSource {
  private readonly studyRows: LearnerStudyRowSource;
  private readonly scope: LearnerScopeSource;
  private readonly signals: LearnerSignalSource;

  constructor(options: LearnerContextBuilderOptions) {
    this.studyRows = options.studyRows;
    this.scope = options.scope;
    this.signals = options.signals;
  }

  /**
   * Assemble the snapshot for `owner`. A guest gets the empty snapshot. A registered learner's three reads run
   * in parallel; an empty studied set yields a valid empty snapshot (cold start), not an error.
   */
  async build(owner: ConversationOwner): Promise<LearnerContextSnapshot> {
    if (!("userId" in owner)) {
      if (owner.guestKey.trim() === "") {
        throw new Error("Failed to build learner context: guestKey must be non-empty");
      }
      return emptyLearnerContextSnapshot();
    }
    if (owner.userId.trim() === "") {
      throw new Error("Failed to build learner context: userId must be non-empty");
    }

    const userId = owner.userId;
    const [rows, scope, counts] = await Promise.all([
      this.studyRows.listStudyRows(userId),
      this.scope.getScope(userId),
      this.signals.countEventsByType(userId),
    ]);

    const studiedItemKeys = [...getStudiedSet(rows)].sort();
    const signals: LearnerSignalCount[] = ACTIVITY_EVENT_TYPES.map((type) => ({
      type,
      count: counts[type] ?? 0,
    }));

    return {
      studiedItemKeys,
      studiedCount: studiedItemKeys.length,
      scope: { ...scope },
      signals,
    };
  }
}
