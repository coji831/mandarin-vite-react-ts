-- Reviewed migration (Epic 35 / Story 35-4): ADDITIVE-ONLY.
-- Two nullable hint columns on `QuizAttemptAnswer` carrying the failed SRS item
-- (a canonical `SRS_ITEM_TYPES` member + its item id) so a quiz miss can seed
-- a review item with source `quiz_failure` (D8). Both columns are nullable:
-- legacy payloads write NULL and every existing row stays valid without a
-- backfill. No existing column is dropped, renamed or re-typed, and no row is
-- rewritten.
--
-- Hand-written for the same reason as the Epic 27/31/32/34/35 migrations:
-- `prisma migrate dev` is unusable on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- AlterTable
ALTER TABLE "QuizAttemptAnswer"
    ADD COLUMN IF NOT EXISTS "failedItemType" TEXT,
    ADD COLUMN IF NOT EXISTS "failedItemId" TEXT;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "QuizAttemptAnswer"
--     DROP COLUMN "failedItemId",
--     DROP COLUMN "failedItemType";
