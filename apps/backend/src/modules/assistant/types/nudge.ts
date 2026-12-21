/**
 * @file apps/backend/src/modules/assistant/types/nudge.ts
 * @description The one practice nudge of Epic 44 (Story 44-05), rule `nudge.review_due.v1`. Pure functions and
 *   interfaces: no clock, no I/O, no Prisma. The rule is evaluated at request time on the daily-plan payload; nothing
 *   is pushed and no background job runs.
 *
 *   Rules:
 *     - Opt-in default OFF (`optInDefault: false`). A learner who has not opted in never gets a nudge.
 *     - Quiet hours 21:00 to 08:00 learner-local (an overnight window: suppressed when `localHour >= 21` or
 *       `localHour < 8`). Nothing is returned inside the window.
 *     - A missing learner timezone (`localHour === null`) suppresses the nudge. It fails closed.
 *     - Fires only when `reviewDueCount > 0`.
 *     - A/B: the variant is `control` or `nudge`, assigned by a hash of `(experimentId, userId)`, so a learner keeps the
 *       same variant on every request. The control variant is measured but not shown: its `message` is null.
 *
 *   OWNER DECISION (blocks live nudges): the opt-in store and the learner timezone field do not exist in the tree
 *   (`apps/backend/prisma/schema.prisma` has neither). Until the owner approves a store, the default sources in
 *   `services/nudge-sources.ts` return "not opted in" and "no timezone", so no nudge reaches a learner. The question
 *   the owner must answer: "Where is the per-learner nudge opt-in stored (a new Prisma field or model), and where is
 *   the learner IANA timezone stored (a new field on the user profile, set by which surface)?"
 */

import { createHash } from "node:crypto";
import type { ContentNudge } from "@mandarin/shared-types";

/** The only nudge rule id in v1 (`ContentNudge.ruleId`). */
export const NUDGE_RULE_ID = "nudge.review_due.v1" as const;

/** The default experiment id of the rule. The rule config may override it; the payload carries it unchanged. */
export const NUDGE_EXPERIMENT_ID = "nudge_review_due_v1";

/** The shown variant. Its message is the nudge text. */
export const NUDGE_TREATMENT_VARIANT = "nudge" as const;

/** The measured, not shown variant. Its message is null. */
export const NUDGE_CONTROL_VARIANT = "control" as const;

/** The two A/B variants. */
export type NudgeVariant = typeof NUDGE_CONTROL_VARIANT | typeof NUDGE_TREATMENT_VARIANT;

/** Quiet hours in learner-local clock hours (0 to 23). `startHour` opens the window and `endHour` closes it. */
export interface NudgeQuietHours {
  startHour: number;
  endHour: number;
}

/** The quiet-hours window of the rule: 21:00 to 08:00 learner-local (D4). */
export const NUDGE_QUIET_HOURS: NudgeQuietHours = { startHour: 21, endHour: 8 };

/** The facts the rule reads. `localHour` is null when the learner's timezone is unknown. */
export interface NudgeRuleContext {
  reviewDueCount: number;
  optedIn: boolean;
  localHour: number | null;
}

/** The nudge rule (`{id, experimentId, optInDefault: false, quietHours, matches}`). Backend-only. */
export interface NudgeRule {
  readonly id: typeof NUDGE_RULE_ID;
  readonly experimentId: string;
  readonly optInDefault: false;
  readonly quietHours: NudgeQuietHours;
  matches(context: NudgeRuleContext): boolean;
}

/** Reads whether a learner opted in to practice nudges. The default source is fail-closed (see nudge-sources.ts). */
export interface NudgeOptInSource {
  isOptedIn(userId: string): Promise<boolean>;
}

/** Reads a learner's IANA timezone (for example `Asia/Ho_Chi_Minh`), or null when none is stored. */
export interface LearnerTimeZoneSource {
  timeZoneOf(userId: string): Promise<string | null>;
}

function assertClockHour(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0 || value > 23) {
    throw new Error(
      `Failed to evaluate nudge quiet hours: ${name} must be an integer from 0 to 23`,
    );
  }
}

/**
 * True when `localHour` is inside the quiet window. The window is overnight when `startHour > endHour`: for 21 to 8 it
 * is `localHour >= 21 || localHour < 8`. The window is half-open: `startHour` itself is quiet, `endHour` itself is not.
 */
export function isInQuietHours(localHour: number, quietHours: NudgeQuietHours): boolean {
  assertClockHour("localHour", localHour);
  assertClockHour("startHour", quietHours.startHour);
  assertClockHour("endHour", quietHours.endHour);
  if (quietHours.startHour <= quietHours.endHour) {
    return localHour >= quietHours.startHour && localHour < quietHours.endHour;
  }
  return localHour >= quietHours.startHour || localHour < quietHours.endHour;
}

/**
 * The learner-local clock hour (0 to 23) of `instant` in `timeZone`, or null when no timezone is stored or the stored
 * value is not a valid IANA zone. Never throws: an invalid zone fails closed like a missing one.
 */
export function localHourIn(instant: Date, timeZone: string | null): number | null {
  if (timeZone === null || timeZone.trim() === "") {
    return null;
  }
  try {
    const hourPart = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .find((part) => part.type === "hour");
    if (hourPart === undefined) {
      return null;
    }
    const hour = Number(hourPart.value);
    return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null;
  } catch {
    return null;
  }
}

/**
 * The deterministic A/B variant for one learner and one experiment. A SHA-256 of `experimentId:userId` decides the
 * first byte's parity, so the same inputs always give the same variant and no randomness is involved.
 */
export function assignNudgeVariant(userId: string, experimentId: string): NudgeVariant {
  const digest = createHash("sha256").update(`${experimentId}:${userId}`).digest();
  return digest[0] % 2 === 0 ? NUDGE_CONTROL_VARIANT : NUDGE_TREATMENT_VARIANT;
}

/** The nudge text for the treatment variant. Plain English, with the review count as the only number. */
export function nudgeMessageFor(reviewDueCount: number): string {
  const noun = reviewDueCount === 1 ? "review" : "reviews";
  return `You have ${reviewDueCount} ${noun} due. A few minutes now keeps them fresh.`;
}

/**
 * Builds the `ContentNudge` payload for a learner the rule matched. The control variant carries `message: null`; the
 * treatment variant carries the nudge text.
 */
export function buildNudge(rule: NudgeRule, userId: string, reviewDueCount: number): ContentNudge {
  const variant = assignNudgeVariant(userId, rule.experimentId);
  return {
    ruleId: rule.id,
    experimentId: rule.experimentId,
    variant,
    message: variant === NUDGE_TREATMENT_VARIANT ? nudgeMessageFor(reviewDueCount) : null,
  };
}

/** Creates the `nudge.review_due.v1` rule. Its `matches` is the single truth table of the nudge. */
export function createReviewDueNudgeRule(
  experimentId: string = NUDGE_EXPERIMENT_ID,
  quietHours: NudgeQuietHours = NUDGE_QUIET_HOURS,
): NudgeRule {
  if (experimentId.trim() === "") {
    throw new Error("Failed to create nudge rule: experimentId must be a non-empty string");
  }
  return {
    id: NUDGE_RULE_ID,
    experimentId,
    optInDefault: false,
    quietHours,
    matches(context: NudgeRuleContext): boolean {
      if (!context.optedIn) {
        return false;
      }
      if (context.localHour === null) {
        return false;
      }
      if (context.reviewDueCount <= 0) {
        return false;
      }
      return !isInQuietHours(context.localHour, quietHours);
    },
  };
}
