-- Reviewed migration (Epic 32 / Story 32-2): ADDITIVE-ONLY.
-- One new append-only table for the learning-behavior / analytics event log:
-- no existing table, column or row is touched. The table is range-partitioned
-- monthly on "createdAt", so the primary key must include the partition key
-- ("id", "createdAt"). "createdAt" defaults to the database server clock
-- (CURRENT_TIMESTAMP) as the server-time anchor; application code never
-- supplies it. There is intentionally no FK to "User". Only the two btree
-- indexes below are created (no GIN index on "payload" in v1).
--
-- Hand-written for the same reason as the Epic 27/31 migrations: `prisma
-- migrate dev` is unusable on this repository (an already-applied migration
-- was edited afterwards, and it offers only a reset), so the partitioned DDL
-- is authored and reviewed by hand.

-- CreateTable
CREATE TABLE "ActivityEvent" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityEvent_pkey" PRIMARY KEY ("id", "createdAt")
) PARTITION BY RANGE ("createdAt");

-- CreatePartitions (monthly, migration month + next)
CREATE TABLE "ActivityEvent_2026_12" PARTITION OF "ActivityEvent" FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00');

CREATE TABLE "ActivityEvent_2027_01" PARTITION OF "ActivityEvent" FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00');

-- CreateIndex
CREATE INDEX "ActivityEvent_type_createdAt_idx" ON "ActivityEvent"("type", "createdAt");

-- CreateIndex
CREATE INDEX "ActivityEvent_userId_createdAt_idx" ON "ActivityEvent"("userId", "createdAt");

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "ActivityEvent";
