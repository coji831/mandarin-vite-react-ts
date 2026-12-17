-- Reviewed migration (Epic 31 / Story 31-3): ADDITIVE-ONLY.
-- One new result-only table for the scoring POST idempotency store (F-08):
-- one row per `Idempotency-Key` (unique), holding the stored scoring result
-- only — never audio or F0 samples (F-02). No existing table, column or row
-- is touched. Quota charge-once is 31's own: the guest attempt counter counts
-- these scored rows, so a replay never adds a scored attempt.
--
-- Hand-written for the same reason as the Epic 27/28/29/30 migrations:
-- `prisma migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- CreateTable
CREATE TABLE "ToneGateAttempt" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "ownerKey" TEXT NOT NULL,
    "isGuest" BOOLEAN NOT NULL DEFAULT false,
    "mode" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "drillIndex" INTEGER NOT NULL,
    "totalDrills" INTEGER NOT NULL,
    "attemptNumber" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL,
    "verdict" JSONB NOT NULL,
    "failingPairs" JSONB,
    "nextStep" TEXT,
    "quotaState" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ToneGateAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ToneGateAttempt_idempotencyKey_key" ON "ToneGateAttempt"("idempotencyKey");

-- CreateIndex
CREATE INDEX "ToneGateAttempt_ownerKey_mode_createdAt_idx" ON "ToneGateAttempt"("ownerKey", "mode", "createdAt");

-- CreateIndex
CREATE INDEX "ToneGateAttempt_ownerKey_mode_attemptNumber_idx" ON "ToneGateAttempt"("ownerKey", "mode", "attemptNumber");

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "ToneGateAttempt";
