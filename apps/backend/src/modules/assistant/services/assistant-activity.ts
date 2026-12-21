/**
 * @file apps/backend/src/modules/assistant/services/assistant-activity.ts
 * @description P6 conversation activity emission and T20 leg-1 sample tags (Epic 43 / Story 43-06, Epic 32
 *   union). The emitter writes only the Epic 32 `ActivityEventInput` members `conversation_started`,
 *   `conversation_turn`, `topic_coverage` and `vocab_produced`, built through the activity module's
 *   `conversationActivityEvents` constructors so the type names stay inside the activity module. Payloads carry
 *   identifiers and the two T20 tags only, never message or reply text. Only registered callers are recorded: a
 *   guest has no `userId`, and Epic 32 never records guest events (T12). Emission is best-effort: a failing
 *   writer is logged and never reaches the turn.
 */

import type { ActivityEventInput } from "@mandarin/shared-types";
import { conversationActivityEvents } from "../../activity/index.js";
import { createLogger } from "../../../shared/utils/logger.js";
import type { ConversationOwner } from "../types/conversation-memory.js";
import type { AssistantActivityRecorder, ConversationTurnTags } from "../types/activity.js";
import type { AssistantToolHit, AssistantToolResult } from "../types/tools.js";

const logger = createLogger("AssistantActivity");

/**
 * A turn is high confidence only when the retriever returned a confident hit this turn. A turn with no tool
 * call, only low-confidence results, or a failed retrieval is low confidence. `redirect` is false: the v1
 * assistant has no redirect path, so the tag is recorded as a measured absence, not an inferred signal.
 */
export function conversationTurnTags(
  toolResults: readonly AssistantToolResult[],
): ConversationTurnTags {
  const confident = toolResults.some((result) => result.status === "hits");
  return { lowConfidence: !confident, redirect: false };
}

/**
 * Content surfaced by confident hits this turn, mapped to the P6 events: a grammar hit is a covered topic, a
 * word hit is a vocabulary item. Candidates from low-confidence results are not surfaced and emit nothing.
 * Each identifier is emitted once per turn.
 */
export function conversationContentEvents(
  toolResults: readonly AssistantToolResult[],
): ActivityEventInput[] {
  const events: ActivityEventInput[] = [];
  const seen = new Set<string>();
  for (const result of toolResults) {
    if (result.status !== "hits") continue;
    for (const hit of result.hits) {
      const event = contentHitEvent(hit);
      if (event === undefined) continue;
      const key = `${hit.kind}:${hit.contentId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      events.push(event);
    }
  }
  return events;
}

function contentHitEvent(hit: AssistantToolHit): ActivityEventInput | undefined {
  if (hit.kind === "grammar") {
    return conversationActivityEvents.topicCoverage({ topicId: hit.contentId });
  }
  if (hit.kind === "word") {
    return conversationActivityEvents.vocabProduced({ vocabId: hit.contentId });
  }
  return undefined;
}

/** The registered user id behind an owner, or undefined for a guest (never recorded). */
export function registeredUserIdOf(owner: ConversationOwner): string | undefined {
  return "userId" in owner ? owner.userId : undefined;
}

export class AssistantActivityEmitter {
  constructor(private readonly recorder: AssistantActivityRecorder | undefined) {}

  /** Emitted once, on the first turn of a session (empty retained memory). */
  conversationStarted(owner: ConversationOwner, sessionId: string): void {
    this.write(owner, conversationActivityEvents.conversationStarted({ sessionId }));
  }

  /**
   * Emitted for each completed turn: the `conversation_turn` T20 sample, then the topic and vocabulary events
   * for the confident hits of the same turn.
   */
  turnCompleted(
    owner: ConversationOwner,
    sessionId: string,
    turnIndex: number,
    toolResults: readonly AssistantToolResult[],
  ): void {
    const tags = conversationTurnTags(toolResults);
    this.write(
      owner,
      conversationActivityEvents.conversationTurn({ sessionId, turnIndex, ...tags }),
    );
    for (const event of conversationContentEvents(toolResults)) {
      this.write(owner, event);
    }
  }

  /** Fail-open: a recorder that throws is logged and the turn continues. */
  private write(owner: ConversationOwner, event: ActivityEventInput): void {
    const userId = registeredUserIdOf(owner);
    if (this.recorder === undefined || userId === undefined) return;
    try {
      this.recorder.record(userId, event);
    } catch (error) {
      logger.warn(`Failed to record assistant activity event ${event.type}`, error);
    }
  }
}
