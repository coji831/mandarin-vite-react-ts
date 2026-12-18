-- Reviewed migration (Epic 35 / Story 35-2): ADDITIVE-ONLY.
-- Four mastery-backing columns on `SrsCardState` for the locked audio_spoken
-- predicate (D1/D2). Three NOT NULL columns carry a DEFAULT so every existing
-- row stays valid without a backfill; `lastProductionAt` is nullable ("no
-- production recorded yet"). No existing column is dropped, renamed or
-- re-typed, `ReviewItem` and the four-column unique index are untouched, and
-- no row is rewritten.
--
-- `stabilityDays` is written by `ReviewService.recordRating` for
-- `skillDimension = 'audio_spoken'` only: good/easy raise it to
-- max(previous, intervalDays), again resets it to 0. The counters stay
-- cumulative. Epic 45 can later write real FSRS stability into the same field.
--
-- Hand-written for the same reason as the Epic 27/31/32/34 migrations:
-- `prisma migrate dev` is unusable on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- AlterTable
ALTER TABLE "SrsCardState"
    ADD COLUMN IF NOT EXISTS "stabilityDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "productionSuccessCount" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "productionSessionCount" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "lastProductionAt" TIMESTAMP(3);

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "SrsCardState"
--     DROP COLUMN "lastProductionAt",
--     DROP COLUMN "productionSessionCount",
--     DROP COLUMN "productionSuccessCount",
--     DROP COLUMN "stabilityDays";
