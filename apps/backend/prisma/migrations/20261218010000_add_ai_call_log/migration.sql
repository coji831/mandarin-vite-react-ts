-- Reviewed migration (Epic 34 / Story 34-3): ADDITIVE-ONLY.
-- One new append-only AI call ledger: no existing table, column or row is
-- touched. The table is range-partitioned monthly on "createdAt", so the
-- primary key must include the partition key ("id", "createdAt"). "createdAt"
-- defaults to the database server clock (CURRENT_TIMESTAMP) as the server-time
-- anchor; application code never supplies it. There is intentionally no FK to
-- "User". No raw audio column (F-02). Only the three btree indexes below are
-- created.
--
-- Hand-written for the same reason as the Epic 27/31/32 migrations: `prisma
-- migrate dev` is unusable on this repository (an already-applied migration
-- was edited afterwards, and it offers only a reset), so the partitioned DDL
-- is authored and reviewed by hand.

-- CreateTable
CREATE TABLE "AICallLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,
    "guestKey" TEXT,
    "surface" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT,
    "promptId" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL,
    "schemaValid" BOOLEAN NOT NULL DEFAULT false,
    "fallback" BOOLEAN NOT NULL DEFAULT false,
    "ok" BOOLEAN NOT NULL DEFAULT true,
    "errorCode" TEXT,
    "costMicros" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "promptText" TEXT,
    "responseText" TEXT,
    "payloadScrubbed" BOOLEAN NOT NULL DEFAULT false,
    "outcome" TEXT,
    "outcomeAt" TIMESTAMP(3),
    "retrievalHit" BOOLEAN,
    "lowConfidence" BOOLEAN,
    "redirect" BOOLEAN,
    "goldenSetId" TEXT,
    "requestId" TEXT,

    CONSTRAINT "AICallLog_pkey" PRIMARY KEY ("id", "createdAt")
) PARTITION BY RANGE ("createdAt");

-- CreatePartitions (monthly, migration month + next)
CREATE TABLE "AICallLog_2026_12" PARTITION OF "AICallLog" FOR VALUES FROM ('2026-12-01 00:00:00') TO ('2027-01-01 00:00:00');

CREATE TABLE "AICallLog_2027_01" PARTITION OF "AICallLog" FOR VALUES FROM ('2027-01-01 00:00:00') TO ('2027-02-01 00:00:00');

-- CreateIndex
CREATE INDEX "AICallLog_surface_createdAt_idx" ON "AICallLog"("surface", "createdAt");

-- CreateIndex
CREATE INDEX "AICallLog_userId_createdAt_idx" ON "AICallLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AICallLog_guestKey_createdAt_idx" ON "AICallLog"("guestKey", "createdAt");

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "AICallLog";
