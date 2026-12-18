-- Reviewed migration (Epic 34 / Story 34-2): ADDITIVE-ONLY.
-- One new server-side feature-flag table: key/value rows read by
-- `FeatureFlagStore` (DB -> 30 s in-memory cache -> built-in default). No
-- existing table, column or row is touched. The table may start empty: a
-- missing row returns the built-in default. No HTTP route mutates flags in v1
-- (flag changes are DB/script only).
--
-- Hand-written for the same reason as the Epic 27/31/32 migrations: `prisma
-- migrate dev` is unusable on this repository (an already-applied migration
-- was edited afterwards, and it offers only a reset), so the DDL is authored
-- and reviewed by hand.

-- CreateTable
CREATE TABLE "AiFeatureFlag" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiFeatureFlag_pkey" PRIMARY KEY ("key")
);

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "AiFeatureFlag";
