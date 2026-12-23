-- Reviewed migration (Epic 48 / Story 48-4): ADDITIVE-ONLY.
-- One new release feature-flag table, read at the API/router by
-- `ReleaseFlagEvaluator`. No existing table, column or row is touched; the
-- Epic 34 `AiFeatureFlag` table is unchanged. A flag with no row evaluates to
-- OFF. `rollout_cohort` may be NULL on a row written outside the application;
-- the evaluator treats NULL as an empty allow-list.
--
-- Generated with `prisma migrate diff --from-schema <previous> --to-schema
-- <current> --script` (no database connection), then reviewed by hand.

-- CreateTable
CREATE TABLE "FeatureFlag" (
    "flag_key" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "rollout_cohort" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updated_by_admin_id" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("flag_key")
);


-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "FeatureFlag";
