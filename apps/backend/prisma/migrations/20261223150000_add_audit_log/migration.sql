-- Reviewed migration (Epic 48 / Story 48-2): ADDITIVE-ONLY.
-- One new append-only table, `AuditLog`, for the who/when/what record of every admin write. No existing
-- table, column, index or row is touched. The table has no foreign key to `User`, so a row outlives the
-- actor's account. No column has a default that rewrites existing data (`occurred_at` defaults to
-- CURRENT_TIMESTAMP on insert only).
--
-- Generated with `prisma migrate diff --from-schema <previous> --to-schema <current> --script`
-- (no database connection), then reviewed by hand.

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "details" JSONB,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_actor_user_id_occurred_at_idx" ON "AuditLog"("actor_user_id", "occurred_at");

-- CreateIndex
CREATE INDEX "AuditLog_action_occurred_at_idx" ON "AuditLog"("action", "occurred_at");

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "AuditLog";
