/**
 * @file apps/backend/src/modules/release-flags/types/release-flags.ts
 * @description Epic 48 / Story 48-4: the closed set of release feature-flag keys and the
 *   evaluation input contract. Release flags are separate from the Epic 34 AI flags
 *   (`AiFeatureFlag`, `src/modules/ai`).
 */

/**
 * Release flag keys. Closed: a key outside this list is refused by `isReleaseFlagKey`, so a
 * typo fails closed rather than reading an unknown row. `month4_pivot_enabled` is the binding
 * pre-answer (epic 48 plan). `path_switcher_enabled` was removed 2026-12-23 (no route or caller
 * existed); `bridge_enabled` replaces it. The writing and guardrail-nudge keys are proposed
 * names pending owner confirmation.
 */
export const RELEASE_FLAG_KEYS = [
  "month4_pivot_enabled",
  "bridge_enabled",
  "writing_surface_enabled",
  "guardrail_nudges_enabled",
] as const;

export type ReleaseFlagKey = (typeof RELEASE_FLAG_KEYS)[number];

export function isReleaseFlagKey(value: unknown): value is ReleaseFlagKey {
  return typeof value === "string" && (RELEASE_FLAG_KEYS as readonly string[]).includes(value);
}

/**
 * How a guest (no verified userId) is evaluated for a key.
 * - `off`: a guest is always OFF. The default for every key unless named below.
 * - `follow`: a guest gets the row value: ON when the row is enabled with an empty cohort. A guest
 *   cannot be named in a cohort, so a restricted cohort keeps a guest OFF.
 *
 * Decision 2026-12-23 (architect, owner confirmed): `bridge_enabled` and `month4_pivot_enabled`
 * are `follow`, because their routes are guest-reachable (`OptionalAuthGuard`) and a guest read
 * must keep returning the prior behaviour while the row is ON. All other keys stay `off`.
 */
export type ReleaseFlagGuestPolicy = "off" | "follow";

export const RELEASE_FLAG_GUEST_POLICY: Readonly<Record<ReleaseFlagKey, ReleaseFlagGuestPolicy>> = {
  month4_pivot_enabled: "follow",
  bridge_enabled: "follow",
  writing_surface_enabled: "off",
  guardrail_nudges_enabled: "off",
};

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
