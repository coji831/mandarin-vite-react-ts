/**
 * @file apps/backend/src/modules/assistant/types/c17-judge.ts
 * @description C17 LLM-as-judge spot-check contract (Epic 44 / Story 44-06, decision D6). Pure: the sampling rule,
 *   the cap constants and the structured log record. No I/O, so the sampling decision is pinned by plain tests.
 *
 *   Sampling rule (chosen at build, recorded in the story Status): a generation is judged when
 *   `sha256(subjectKey + "\n" + contentId)`, read as the first four bytes big-endian, mod 100 is below
 *   `C17_JUDGE_SAMPLE_PERCENT`. The subject key is `user:<userId>` for a registered learner and `guest:<guestKey>` for
 *   a guest. Nothing in the decision reads a random source, so the same learner and content id always decide the same.
 *
 *   The judge is charged to the system daily call cap, never to `IAIQuota`. The cap source is an OWNER DECISION: no
 *   system-level spend cap exists in Epic 34 (the only spend control is the guest-scoped breaker), so this is a
 *   conservative default constant injected through the service deps, not a governed cost limit.
 */

import { createHash } from "node:crypto";
import type { AIFeature } from "@mandarin/shared-types";
import type { AIUsageContext } from "../../ai/index.js";

/** The AI feature and gateway task the judge is recorded under. Additive Epic 34 contract touch (see 44-06 story). */
export const C17_JUDGE_FEATURE: AIFeature = "c17_judge";

/** The share of successful generations that are judged. */
export const C17_JUDGE_SAMPLE_PERCENT = 10;

/**
 * OWNER DECISION. The system judge cap is a count of judged calls per UTC day. 50 is a conservative default:
 * at a 10 % sample it covers roughly 500 generations a day before the cap closes. A real spend cap in micro-USD
 * needs Epic 34's cost governance; until the owner sets one, this constant is the only limit.
 */
export const C17_JUDGE_DEFAULT_DAILY_CALL_CAP = 50;

/** The counter key prefix for the system judge cap. The key is per UTC day and expires at its midnight. */
const C17_JUDGE_CAP_KEY_PREFIX = "c17_judge:calls";

/** Why a sampled generation was or was not judged. `unavailable` means the cap counter could not be read. */
export type C17CapDecision = "allowed" | "exhausted" | "unavailable";

export type C17Verdict = "acceptable" | "unacceptable";

/**
 * One structured record per sampled generation (Story 44-06 AC3). `agreement` is true when the judge verdict matches
 * the Guardian verdict; on a Guardian-passed set the Guardian verdict is `pass`, so agreement is `verdict ===
 * "acceptable"`. It is null when no verdict exists. No learner identifier and no free text is written.
 */
export interface C17JudgeLogRecord {
  event: "c17_judge";
  contentId: string;
  verdict: C17Verdict | null;
  agreement: boolean | null;
  sampled: true;
  capDecision: C17CapDecision;
}

/** The subject key the sampler hashes, or null when the actor has no learner or guest identity. */
export function c17SubjectKey(actor: Pick<AIUsageContext, "userId" | "guestKey">): string | null {
  if (typeof actor.userId === "string" && actor.userId !== "") {
    return `user:${actor.userId}`;
  }
  if (typeof actor.guestKey === "string" && actor.guestKey !== "") {
    return `guest:${actor.guestKey}`;
  }
  return null;
}

/** The stable bucket in `0..99` of one (subject, contentId) pair. */
export function c17SampleBucket(subjectKey: string, contentId: string): number {
  const digest = createHash("sha256").update(`${subjectKey}\n${contentId}`, "utf8").digest();
  return digest.readUInt32BE(0) % 100;
}

/** True when the generation falls in the judged sample. */
export function isC17JudgeSampled(subjectKey: string, contentId: string): boolean {
  return c17SampleBucket(subjectKey, contentId) < C17_JUDGE_SAMPLE_PERCENT;
}

/** The UTC-day counter key of the system judge cap. */
export function c17CapKey(now: Date): string {
  return `${C17_JUDGE_CAP_KEY_PREFIX}:${now.toISOString().slice(0, 10)}`;
}

/** `EXPIREAT` epoch seconds for the cap key: the next UTC midnight after `now`. */
export function c17CapResetAtEpochSeconds(now: Date): number {
  const nextMidnightMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.floor(nextMidnightMs / 1000);
}
