/**
 * @file apps/backend/src/modules/assistant/services/StudiedSetLoader.ts
 * @description Per-user studied-set loader for the Epic 44 Guardian whitelist (Story 44-01). It reads the learner's
 *   study rows through the injected `LearnerStudyRowSource` (the assistant `LearnerContextRepository`, which
 *   delegates to the study module's reviewed SRS read, so no query is added here) and returns the set that
 *   `getStudiedSet` builds from them. The keys are `${itemType}:${itemId}`, imported from `@mandarin/shared-constants`
 *   and never redeclared. A guest owner has no SRS rows, so it gets the empty set without any read.
 */

import { getStudiedSet } from "@mandarin/shared-constants";
import type { ConversationOwner } from "../types/conversation-memory.js";
import type { LearnerStudyRowSource } from "../types/learner-context.js";

export class StudiedSetLoader {
  constructor(private readonly studyRows: LearnerStudyRowSource) {}

  /**
   * The studied set for `owner`. A guest gets an empty set and the study-row source is not called. A registered
   * learner with no study rows (cold start) gets an empty set, which is a valid result, not an error.
   */
  async load(owner: ConversationOwner): Promise<ReadonlySet<string>> {
    if (!("userId" in owner)) {
      if (owner.guestKey.trim() === "") {
        throw new Error("Failed to load studied set: guestKey must be non-empty");
      }
      return new Set<string>();
    }
    if (owner.userId.trim() === "") {
      throw new Error("Failed to load studied set: userId must be non-empty");
    }

    const rows = await this.studyRows.listStudyRows(owner.userId);
    return getStudiedSet(rows);
  }
}
