-- Reviewed migration (Epic 29 / Story 29-1): ADDITIVE-ONLY.
-- One new insert-only reference table for the 20 minimal-pair tone-gate drills.
-- No existing table, column or row is touched. INERT data: no score, pass/fail
-- or threshold column exists (scoring belongs to Epic 31).
--
-- Hand-written for the same reason as the Epic 27/28 migrations:
-- `prisma migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- CreateTable
CREATE TABLE "ToneGateDrill" (
    "id" TEXT NOT NULL,
    "chinese" TEXT NOT NULL,
    "firstPinyin" TEXT NOT NULL,
    "secondPinyin" TEXT NOT NULL,
    "firstTone" INTEGER NOT NULL,
    "secondTone" INTEGER NOT NULL,
    "tonePattern" TEXT NOT NULL,
    "audioRef" TEXT NOT NULL,
    "content_hash" CHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToneGateDrill_pkey" PRIMARY KEY ("id")
);

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "ToneGateDrill";
