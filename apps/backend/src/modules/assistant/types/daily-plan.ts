/**
 * @file apps/backend/src/modules/assistant/types/daily-plan.ts
 * @description Daily-plan constants, UTC-day helpers and the summary Guardian check (Epic 44 / Story 44-04). Pure
 *   functions with no clock, no I/O and no Prisma client: the caller passes the instant and the allowed numbers.
 *   `checkDailyPlanSummaryText` is the Guardian step for the free-text summary. The Content-Guardian's item rules
 *   (`ContentGuardian.check`) apply to generated items, and a one-line summary has none, so this check enforces the
 *   summary rules: plain English, no Chinese characters (no invented vocabulary), no numbers beyond the rule plan's
 *   counts, no identifier-shaped tokens, and a length bound. It never throws; a rejected text is returned as null.
 */

import { sanitizeText } from "./guardian.js";

/** The `IAIQuota` and `AI_GATEWAY` feature and surface for the daily-plan summary (Epic 34 contract, 44-04). */
export const DAILY_PLAN_SUMMARY_FEATURE = "daily_plan_summary" as const;

/** The rule scheduler's new-word target per day, once the learner has a studied set. */
export const DAILY_NEW_WORDS_TARGET = 5;

/** The longest summary line the Guardian accepts. Matches the prompt's stated bound. */
export const DAILY_PLAN_SUMMARY_MAX_CHARS = 200;

/** CJK Unified Ideographs and the extension A block: any Chinese character in the summary is rejected. */
const CJK_IDEOGRAPH_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff]/u;

/** A whitespace-separated token of 6 or more characters that mixes letters with digits, or holds an underscore. */
function containsIdentifierToken(text: string): boolean {
  return text.split(/\s+/u).some((token) => {
    if (token.length < 6) {
      return false;
    }
    return token.includes("_") || (/[A-Za-z]/u.test(token) && /\d/u.test(token));
  });
}

/**
 * The `YYYY-MM-DD` UTC day of an instant. Built from the UTC accessors so no local time zone changes the day.
 */
export function utcDayOf(instant: Date): string {
  const year = instant.getUTCFullYear();
  const month = String(instant.getUTCMonth() + 1).padStart(2, "0");
  const day = String(instant.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Whole seconds from `instant` to the next UTC midnight, at least 1. The daily-plan cache entry lives until the day
 * rolls over, so its TTL is this value.
 */
export function secondsUntilNextUtcMidnight(instant: Date): number {
  const nextMidnight = Date.UTC(
    instant.getUTCFullYear(),
    instant.getUTCMonth(),
    instant.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((nextMidnight - instant.getTime()) / 1000));
}

/**
 * The Guardian check for the daily-plan summary text. Returns the sanitized text when every rule passes, or null
 * when the text must not be shown. `allowedNumbers` holds the decimal strings of the rule plan's counts; any other
 * number in the text rejects it.
 */
export function checkDailyPlanSummaryText(
  text: string,
  allowedNumbers: ReadonlySet<string>,
): string | null {
  const cleaned = sanitizeText(text).trim();
  if (cleaned === "") {
    return null;
  }
  if (cleaned.length > DAILY_PLAN_SUMMARY_MAX_CHARS) {
    return null;
  }
  if (CJK_IDEOGRAPH_PATTERN.test(cleaned)) {
    return null;
  }
  if (containsIdentifierToken(cleaned)) {
    return null;
  }
  const numbers = cleaned.match(/\d+/gu) ?? [];
  for (const number of numbers) {
    if (!allowedNumbers.has(number)) {
      return null;
    }
  }
  return cleaned;
}
