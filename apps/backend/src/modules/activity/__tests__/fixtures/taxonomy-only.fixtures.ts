/**
 * @file apps/backend/src/modules/activity/__tests__/fixtures/taxonomy-only.fixtures.ts
 * @description Test fixtures for the eight taxonomy-only ActivityEvent members
 *   (Epic 32 / Story 32-6): P6 conversation events (incl. T20 leg-1
 *   low-confidence and redirect samples), the guardrail pair,
 *   `pinyin_reveal_logged` and `register_cta_shown`. Every fixture is typed as
 *   `ActivityEventInput` so the shared-types contract is checked at compile
 *   time. Test-only: lives under `__tests__/` (excluded from the build).
 *
 *   Nothing in Epic 32 emits these members; Epics 37/40/43 emit through
 *   `ActivityService.record` and validate against the same Zod union.
 */
import type { ActivityEventInput } from "@mandarin/shared-types";
import type { TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES } from "../../schemas/activity-event.schema.js";

/** P6 conversation opened for a session. */
export const conversationStartedFixture: ActivityEventInput = {
  type: "conversation_started",
  payload: { sessionId: "conv-session-1" },
};

/** P6 conversation turn with neither T20 capture tag set. */
export const conversationTurnFixture: ActivityEventInput = {
  type: "conversation_turn",
  payload: {
    sessionId: "conv-session-1",
    turnIndex: 0,
    lowConfidence: false,
    redirect: false,
  },
};

/** T20 leg-1 low-confidence sample (`lowConfidence: true`, no redirect). */
export const conversationTurnLowConfidenceFixture: ActivityEventInput = {
  type: "conversation_turn",
  payload: {
    sessionId: "conv-session-1",
    turnIndex: 2,
    lowConfidence: true,
    redirect: false,
  },
};

/** T20 leg-1 redirect sample (`redirect: true`, not low-confidence). */
export const conversationTurnRedirectFixture: ActivityEventInput = {
  type: "conversation_turn",
  payload: {
    sessionId: "conv-session-1",
    turnIndex: 3,
    lowConfidence: false,
    redirect: true,
  },
};

/** P6 conversation topic covered. */
export const topicCoverageFixture: ActivityEventInput = {
  type: "topic_coverage",
  payload: { topicId: "topic-food-ordering" },
};

/** Vocabulary item produced in conversation. */
export const vocabProducedFixture: ActivityEventInput = {
  type: "vocab_produced",
  payload: { vocabId: "word-1" },
};

/** Guardrail pair — speaking session logged. */
export const speakingSessionLoggedFixture: ActivityEventInput = {
  type: "speaking_session_logged",
  payload: { minutes: 12, promptId: "prompt-shadowing-1" },
};

/** Guardrail pair — consecutive zero-output weeks flagged. */
export const speakingZeroOutputFlaggedFixture: ActivityEventInput = {
  type: "speaking_zero_output_flagged",
  payload: { consecutiveZeroWeeks: 2 },
};

/** Pinyin reveal logged (Epic 40 consumer). */
export const pinyinRevealLoggedFixture: ActivityEventInput = {
  type: "pinyin_reveal_logged",
  payload: { surface: "word-card", itemId: "word-1" },
};

/** Register CTA shown (OI-6 member; no route exists in Epic 32). */
export const registerCtaShownFixture: ActivityEventInput = {
  type: "register_cta_shown",
  payload: { surface: "conversation-end" },
};

/** One canonical fixture per taxonomy-only member, keyed by event type. */
export const TAXONOMY_ONLY_EVENT_FIXTURES: Record<
  (typeof TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES)[number],
  ActivityEventInput
> = {
  conversation_started: conversationStartedFixture,
  conversation_turn: conversationTurnFixture,
  topic_coverage: topicCoverageFixture,
  vocab_produced: vocabProducedFixture,
  speaking_session_logged: speakingSessionLoggedFixture,
  speaking_zero_output_flagged: speakingZeroOutputFlaggedFixture,
  pinyin_reveal_logged: pinyinRevealLoggedFixture,
  register_cta_shown: registerCtaShownFixture,
};
