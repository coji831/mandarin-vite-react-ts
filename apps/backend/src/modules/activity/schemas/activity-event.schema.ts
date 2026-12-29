/**
 * @file apps/backend/src/modules/activity/schemas/activity-event.schema.ts
 * @description Strict Zod schemas for the ActivityEvent write path (Epic 32 /
 *   Stories 32-1 and 32-6). Story 32-1 covers the five closed-epic
 *   write-surface members (`account_registered`, `review_rating`,
 *   `quiz_completed`, `gate_passed`, `track_selected`); Story 32-6 adds the
 *   eight taxonomy-only members (`conversation_started`, `conversation_turn`,
 *   `topic_coverage`, `vocab_produced`, `speaking_session_logged`,
 *   `speaking_zero_output_flagged`, `pinyin_reveal_logged`,
 *   `register_cta_shown`), so the discriminated union covers all 13 members.
 *
 *   Every payload schema is `.strict()`: unknown keys (including `createdAt` /
 *   `timestamp` client-timestamp fields) are rejected. `responseMs` is accepted
 *   only on `review_rating` and `quiz_completed`; `experimentId` and `variant`
 *   are accepted on every member (T18 amendment). `conversation_turn` carries
 *   the T20 leg-1 capture tags (`lowConfidence`, `redirect`) and never message
 *   text.
 */
import { z } from "zod";
import type {
  AccountRegisteredPayload,
  ActivityEventInput,
  ConversationStartedPayload,
  ConversationTurnPayload,
  GatePassedPayload,
  LearningTrack,
  ListeningPracticeCompletedPayload,
  PinyinRevealLoggedPayload,
  QuizCompletedPayload,
  RegisterCtaShownPayload,
  ReviewRatingPayload,
  SpeakingSessionLoggedPayload,
  SpeakingZeroOutputFlaggedPayload,
  TopicCoveragePayload,
  TrackSelectedPayload,
  VocabProducedPayload,
} from "@mandarin/shared-types";

/** The five closed-epic write-surface members validated in Story 32-1. */
export const CLOSED_EPIC_ACTIVITY_EVENT_TYPES = [
  "account_registered",
  "review_rating",
  "quiz_completed",
  "gate_passed",
  "track_selected",
] as const;

/**
 * The eight taxonomy-only members validated in Story 32-6. Emitters are
 * Epics 37 (`speaking_*`), 40 (`pinyin_reveal_logged`) and 43 (P6
 * conversation events); nothing in Epic 32 emits them.
 */
export const TAXONOMY_ONLY_ACTIVITY_EVENT_TYPES = [
  "conversation_started",
  "conversation_turn",
  "topic_coverage",
  "vocab_produced",
  "speaking_session_logged",
  "speaking_zero_output_flagged",
  "pinyin_reveal_logged",
  "register_cta_shown",
] as const;

const nonEmptyString = z.string().min(1);
const optionalNonEmptyString = z.string().min(1).optional();
const optionalNullableNonEmptyString = z.string().min(1).nullable().optional();
const nonNegativeFiniteNumber = z.number().finite().min(0);

/** `LearningTrack` is kept in lockstep with `@mandarin/shared-types`. */
const learningTrackSchema = z.enum(["fast_casual", "standard_hsk"]);

/** Fields accepted on every ActivityEvent payload (T18 amendment). */
export const activityEventPayloadBaseSchema = z
  .object({
    experimentId: optionalNullableNonEmptyString,
    variant: optionalNullableNonEmptyString,
  })
  .strict();

/** P6 conversation opened for a session (taxonomy-only, Story 32-6). */
export const conversationStartedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    sessionId: nonEmptyString,
  })
  .strict();

/**
 * One P6 conversation turn (taxonomy-only, Story 32-6). Both T20 leg-1
 * capture tags are required; unknown keys (e.g. `transcript`/`text`) are
 * rejected by `.strict()`.
 */
export const conversationTurnPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    sessionId: nonEmptyString,
    turnIndex: z.number().int().min(0),
    lowConfidence: z.boolean(),
    redirect: z.boolean(),
  })
  .strict();

/** A P6 conversation topic was covered (taxonomy-only, Story 32-6). */
export const topicCoveragePayloadSchema = activityEventPayloadBaseSchema
  .extend({
    topicId: nonEmptyString,
  })
  .strict();

/** A vocabulary item was produced in conversation (taxonomy-only, Story 32-6). */
export const vocabProducedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    vocabId: nonEmptyString,
  })
  .strict();

/** Guardrail pair — speaking session logged (taxonomy-only, Story 32-6). */
export const speakingSessionLoggedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    minutes: z.number().finite().min(0).max(1440),
    promptId: optionalNonEmptyString,
  })
  .strict();

/** Guardrail pair — consecutive zero-output weeks (taxonomy-only, Story 32-6). */
export const speakingZeroOutputFlaggedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    consecutiveZeroWeeks: z.number().int().min(1),
  })
  .strict();

/** Pinyin reveal logged (taxonomy-only, Story 32-6; emitted by Epic 40). */
export const pinyinRevealLoggedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    surface: nonEmptyString,
    itemId: nonEmptyString,
  })
  .strict();

/** Register CTA shown (taxonomy-only, Story 32-6; OI-6, no route). */
export const registerCtaShownPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    surface: nonEmptyString,
  })
  .strict();

/** Reader passage opened by a signed-in learner (Story 40-5). */
export const readerTokensOpenedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    passageId: nonEmptyString,
    tokenCount: z.number().int().min(0),
  })
  .strict();

/** Wrong Pinyin-IME candidate (Story 40-5). */
export const typingCandidateWrongPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    itemId: nonEmptyString,
    syllable: nonEmptyString,
  })
  .strict();

/** Account registered — payload is base-only (timestamp is the record `createdAt`). */
export const accountRegisteredPayloadSchema = activityEventPayloadBaseSchema;

/** SRS review rating. */
export const reviewRatingPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    itemType: nonEmptyString,
    itemId: nonEmptyString,
    rating: nonEmptyString,
    skillDimension: optionalNullableNonEmptyString,
    source: optionalNonEmptyString,
    responseMs: nonNegativeFiniteNumber.optional(),
  })
  .strict();

/** Quiz attempt completed. */
export const quizCompletedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    quizType: nonEmptyString,
    passed: z.boolean(),
    totalScore: nonNegativeFiniteNumber,
    maxScore: nonNegativeFiniteNumber,
    accuracy: nonNegativeFiniteNumber,
    responseMs: nonNegativeFiniteNumber.optional(),
  })
  .strict();

/** Tone gate passed (registered accounts only). */
export const gatePassedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    attemptNumber: z.number().int().min(1),
    correctPairs: z.number().int().min(0),
    totalPairs: z.number().int().min(1),
  })
  .strict();

/** Learning track selected via the goal router. */
export const trackSelectedPayloadSchema = activityEventPayloadBaseSchema
  .extend({
    track: learningTrackSchema,
    previousTrack: learningTrackSchema.nullable(),
    changed: z.boolean(),
    source: nonEmptyString,
  })
  .strict();

export const conversationStartedEventSchema = z
  .object({
    type: z.literal("conversation_started"),
    payload: conversationStartedPayloadSchema,
  })
  .strict();

export const conversationTurnEventSchema = z
  .object({
    type: z.literal("conversation_turn"),
    payload: conversationTurnPayloadSchema,
  })
  .strict();

export const topicCoverageEventSchema = z
  .object({
    type: z.literal("topic_coverage"),
    payload: topicCoveragePayloadSchema,
  })
  .strict();

export const vocabProducedEventSchema = z
  .object({
    type: z.literal("vocab_produced"),
    payload: vocabProducedPayloadSchema,
  })
  .strict();

export const speakingSessionLoggedEventSchema = z
  .object({
    type: z.literal("speaking_session_logged"),
    payload: speakingSessionLoggedPayloadSchema,
  })
  .strict();

export const speakingZeroOutputFlaggedEventSchema = z
  .object({
    type: z.literal("speaking_zero_output_flagged"),
    payload: speakingZeroOutputFlaggedPayloadSchema,
  })
  .strict();

export const pinyinRevealLoggedEventSchema = z
  .object({
    type: z.literal("pinyin_reveal_logged"),
    payload: pinyinRevealLoggedPayloadSchema,
  })
  .strict();

export const registerCtaShownEventSchema = z
  .object({
    type: z.literal("register_cta_shown"),
    payload: registerCtaShownPayloadSchema,
  })
  .strict();

export const accountRegisteredEventSchema = z
  .object({
    type: z.literal("account_registered"),
    payload: accountRegisteredPayloadSchema,
  })
  .strict();

export const reviewRatingEventSchema = z
  .object({
    type: z.literal("review_rating"),
    payload: reviewRatingPayloadSchema,
  })
  .strict();

export const quizCompletedEventSchema = z
  .object({
    type: z.literal("quiz_completed"),
    payload: quizCompletedPayloadSchema,
  })
  .strict();

export const gatePassedEventSchema = z
  .object({
    type: z.literal("gate_passed"),
    payload: gatePassedPayloadSchema,
  })
  .strict();

export const trackSelectedEventSchema = z
  .object({
    type: z.literal("track_selected"),
    payload: trackSelectedPayloadSchema,
  })
  .strict();

export const readerTokensOpenedEventSchema = z
  .object({
    type: z.literal("reader_tokens_opened"),
    payload: readerTokensOpenedPayloadSchema,
  })
  .strict();

export const typingCandidateWrongEventSchema = z
  .object({
    type: z.literal("typing_candidate_wrong"),
    payload: typingCandidateWrongPayloadSchema,
  })
  .strict();

/** A finished listening practice (Epic 53 / Story 53-1): the base fields only. */
export const listeningPracticeCompletedPayloadSchema = activityEventPayloadBaseSchema;

export const listeningPracticeCompletedEventSchema = z
  .object({
    type: z.literal("listening_practice_completed"),
    payload: listeningPracticeCompletedPayloadSchema,
  })
  .strict();

export const activityEventSchema = z.discriminatedUnion("type", [
  conversationStartedEventSchema,
  conversationTurnEventSchema,
  topicCoverageEventSchema,
  vocabProducedEventSchema,
  speakingSessionLoggedEventSchema,
  speakingZeroOutputFlaggedEventSchema,
  accountRegisteredEventSchema,
  reviewRatingEventSchema,
  pinyinRevealLoggedEventSchema,
  gatePassedEventSchema,
  quizCompletedEventSchema,
  registerCtaShownEventSchema,
  trackSelectedEventSchema,
  readerTokensOpenedEventSchema,
  typingCandidateWrongEventSchema,
  listeningPracticeCompletedEventSchema,
]);

// ─── Recursive no-PII rule (Epic 32 / Story 32-3) ───────────────────────────
//
// Keys are compared after `normalizeActivityEventKey` (lowercase, `_`/`-`/
// whitespace stripped). A key is rejected when its normalized form EQUALS or
// ENDS WITH a denylisted token — so `user_email` → `useremail` matches
// `email` and `pass-word` → `password` matches `password`, while the valid
// `responseMs` → `responsems` does NOT match `response`. Entries below are
// stored in normalized form. `sessionId` (`sessionid`) and `itemId`
// (`itemid`) do not match any token and pass.

/** Normalized denylist tokens rejected at any depth of an ActivityEvent. */
export const PII_KEY_DENYLIST = [
  "email",
  "password",
  "passwordhash",
  "displayname",
  "name",
  "phone",
  "phonenumber",
  "audio",
  "audiobuffer",
  "f0",
  "transcript",
  "text",
  "message",
  "content",
  "prompt",
  "response",
  "token",
  "ip",
  "ipaddress",
  "useragent",
  "cookie",
] as const;

const PII_KEY_DENYLIST_SET: ReadonlySet<string> = new Set<string>(PII_KEY_DENYLIST);

/** Normalize a candidate key for the no-PII comparison. */
export function normalizeActivityEventKey(key: string): string {
  return key.toLowerCase().replace(/[_\-\s]/g, "");
}

/**
 * True when a key is PII per the denylist: its normalized form equals or ends
 * with a denylisted token (catches `user_email`, `pass-word`, `UserAgent`, …).
 */
export function isPiiKey(key: string): boolean {
  const normalized = normalizeActivityEventKey(key);
  if (PII_KEY_DENYLIST_SET.has(normalized)) return true;
  return PII_KEY_DENYLIST.some((token) => normalized.endsWith(token));
}

type PiiPath = (string | number)[];

/** Depth-first walk over objects/arrays returning the path of every PII key. */
function collectPiiPaths(
  value: unknown,
  basePath: PiiPath = [],
  seen: Set<object> = new Set<object>(),
): PiiPath[] {
  if (value === null || typeof value !== "object") return [];
  if (seen.has(value)) return [];
  seen.add(value);

  const paths: PiiPath[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      paths.push(...collectPiiPaths(item, [...basePath, index], seen));
    });
    return paths;
  }

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path: PiiPath = [...basePath, key];
    if (isPiiKey(key)) {
      paths.push(path);
    }
    paths.push(...collectPiiPaths(child, path, seen));
  }
  return paths;
}

/**
 * Recursively walk `value` (objects and arrays at any depth) and return the
 * dotted path of every key whose normalized form is in `PII_KEY_DENYLIST`
 * (e.g. `["payload.meta.user_email"]`). Returns an empty array when clean.
 */
export function findPiiKeys(value: unknown): string[] {
  return collectPiiPaths(value).map((path) => path.join("."));
}

/** Non-throwing parse result consumed by the ActivityService write path. */
export type ActivityEventParseResult =
  { success: true; data: ActivityEventInput } | { success: false; error: z.ZodError };

/**
 * Parse an untrusted ActivityEvent input against the strict schema set and
 * apply the recursive no-PII key rule. Any PII-denylisted key at any depth
 * (objects and arrays) is rejected with a `ZodError` carrying the offending
 * path; unknown keys/types are rejected by the `.strict()` schemas.
 */
export function parseActivityEvent(input: unknown): ActivityEventParseResult {
  // Walk the raw input (a superset of the parsed output — the strict schemas
  // reject any key they do not declare) so nested/array PII keys are rejected
  // before validation, with an explicit PII error path.
  const piiPaths = collectPiiPaths(input);
  if (piiPaths.length > 0) {
    return {
      success: false,
      error: new z.ZodError(
        piiPaths.map((path) => ({
          code: z.ZodIssueCode.custom,
          path,
          message: `PII key is not allowed in ActivityEvent payload: ${path.join(".")}`,
        })),
      ),
    };
  }

  const result = activityEventSchema.safeParse(input);
  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}

// ─── Contract checks: schema output must stay assignable to shared-types ────
type Expect<T extends true> = T;
type IsSame<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;

export type ActivityEventSchemaContractCheck = [
  Expect<IsSame<z.infer<typeof conversationStartedPayloadSchema>, ConversationStartedPayload>>,
  Expect<IsSame<z.infer<typeof conversationTurnPayloadSchema>, ConversationTurnPayload>>,
  Expect<IsSame<z.infer<typeof topicCoveragePayloadSchema>, TopicCoveragePayload>>,
  Expect<IsSame<z.infer<typeof vocabProducedPayloadSchema>, VocabProducedPayload>>,
  Expect<IsSame<z.infer<typeof speakingSessionLoggedPayloadSchema>, SpeakingSessionLoggedPayload>>,
  Expect<
    IsSame<z.infer<typeof speakingZeroOutputFlaggedPayloadSchema>, SpeakingZeroOutputFlaggedPayload>
  >,
  Expect<IsSame<z.infer<typeof pinyinRevealLoggedPayloadSchema>, PinyinRevealLoggedPayload>>,
  Expect<IsSame<z.infer<typeof registerCtaShownPayloadSchema>, RegisterCtaShownPayload>>,
  Expect<IsSame<z.infer<typeof accountRegisteredPayloadSchema>, AccountRegisteredPayload>>,
  Expect<IsSame<z.infer<typeof reviewRatingPayloadSchema>, ReviewRatingPayload>>,
  Expect<IsSame<z.infer<typeof quizCompletedPayloadSchema>, QuizCompletedPayload>>,
  Expect<IsSame<z.infer<typeof gatePassedPayloadSchema>, GatePassedPayload>>,
  Expect<IsSame<z.infer<typeof trackSelectedPayloadSchema>, TrackSelectedPayload>>,
  Expect<
    IsSame<
      z.infer<typeof listeningPracticeCompletedPayloadSchema>,
      ListeningPracticeCompletedPayload
    >
  >,
  Expect<IsSame<z.infer<typeof learningTrackSchema>, LearningTrack>>,
  Expect<IsSame<z.infer<typeof activityEventSchema>, ActivityEventInput>>,
];
