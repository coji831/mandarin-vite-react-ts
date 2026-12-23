-- Epic 48 / Story 48-8 step 0: read-only check of the four launch release flag rows.
-- A missing row returns NULLs in the state columns, which evaluates OFF (see release-flag.evaluator).
-- Run with scripts/verify/query.ts (READ ONLY transaction). Owner command, before the deploy that carries 48-4:
--   cd apps/backend && npx tsx scripts/verify/query.ts scripts/verify/release-flags-state.sql
-- Pass: every row has is_enabled = true and rollout_cohort = [] (empty cohort = every signed-in learner).
SELECT k.flag_key,
       f."is_enabled",
       f."rollout_cohort",
       f."updated_by_admin_id",
       f."updatedAt"
FROM (VALUES ('writing_surface_enabled'), ('guardrail_nudges_enabled'), ('bridge_enabled'), ('month4_pivot_enabled')) AS k(flag_key)
LEFT JOIN "FeatureFlag" f ON f."flag_key" = k.flag_key
ORDER BY k.flag_key;
