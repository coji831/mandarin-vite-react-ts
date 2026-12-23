/**
 * @file apps/backend/src/modules/release-flags/types/release-flags.ts
 * @description Epic 48 / Story 48-4: the closed set of release feature-flag keys and the
 *   evaluation input contract. Release flags are separate from the Epic 34 AI flags
 *   (`AiFeatureFlag`, `src/modules/ai`).
 */

/**
 * Release flag keys. Closed: a key outside this list is refused by `isReleaseFlagKey`, so a
 * typo fails closed rather than reading an unknown row. `month4_pivot_enabled` and
 * `path_switcher_enabled` are the binding pre-answers (epic 48 plan); the bridge, writing and
 * guardrail-nudge keys are proposed names pending owner confirmation.
 */
export const RELEASE_FLAG_KEYS = [
  "month4_pivot_enabled",
  "path_switcher_enabled",
  "bridge_enabled",
  "writing_surface_enabled",
  "guardrail_nudges_enabled",
] as const;

export type ReleaseFlagKey = (typeof RELEASE_FLAG_KEYS)[number];

export function isReleaseFlagKey(value: unknown): value is ReleaseFlagKey {
  return typeof value === "string" && (RELEASE_FLAG_KEYS as readonly string[]).includes(value);
}

/**
 * The actor a flag is evaluated for. `userId` comes only from the verified access token
 * (`req.user`, attached by the auth guard); `null` means a guest. No client-supplied value
 * (header, query, body or cookie) is an input to evaluation.
 */
export interface ReleaseFlagActor {
  userId: string | null;
}

/** One stored release flag row, as the repository returns it. */
export interface ReleaseFlagRow {
  flagKey: string;
  isEnabled: boolean;
  /** Allow-list of User.id values. Empty means every signed-in learner when enabled. */
  rolloutCohort: string[];
}
