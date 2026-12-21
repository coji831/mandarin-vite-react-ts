/**
 * @file apps/backend/src/modules/activity/services/conversation-activity-events.ts
 * @description Typed constructors for the P6 conversation ActivityEvent members (Epic 32 union, Epic 43 / Story
 *   43-06). The taxonomy-only type strings are named here, inside the activity module, so a producer in another
 *   module builds its event through these constructors and passes the result to `ActivityService.record`. Each
 *   constructor returns the Epic 32 `ActivityEventInput` shape unchanged; nothing here validates or writes.
 */

import type {
  ActivityEventInput,
  ConversationStartedPayload,
  ConversationTurnPayload,
  TopicCoveragePayload,
  VocabProducedPayload,
} from "@mandarin/shared-types";

export const conversationActivityEvents = {
  conversationStarted(payload: ConversationStartedPayload): ActivityEventInput {
    return { type: "conversation_started", payload };
  },
  conversationTurn(payload: ConversationTurnPayload): ActivityEventInput {
    return { type: "conversation_turn", payload };
  },
  topicCoverage(payload: TopicCoveragePayload): ActivityEventInput {
    return { type: "topic_coverage", payload };
  },
  vocabProduced(payload: VocabProducedPayload): ActivityEventInput {
    return { type: "vocab_produced", payload };
  },
};
