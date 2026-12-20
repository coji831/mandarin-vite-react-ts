/**
 * @file apps/backend/src/modules/assistant/types/activity.ts
 * @description Seam types for the assistant's P6 activity emission and the T20 leg-1 capture tags (Epic 43 /
 *   Story 43-06). The recorder is the narrow write seam `ActivityService.record` satisfies; the tags carry no
 *   text. The emitter and the tag builder live in `services/assistant-activity.ts`.
 */

import type { ActivityEventInput } from "@mandarin/shared-types";

/** Narrow write seam; `ActivityService.record` satisfies it. */
export interface AssistantActivityRecorder {
  record(userId: string, event: ActivityEventInput): void;
}

/** T20 leg-1 capture tags for one turn. Carry no text. */
export interface ConversationTurnTags {
  lowConfidence: boolean;
  redirect: boolean;
}
