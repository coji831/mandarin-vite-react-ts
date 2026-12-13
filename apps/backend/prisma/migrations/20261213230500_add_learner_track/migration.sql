-- Reviewed migration (Epic 27 / Story 27-3): ADDITIVE-ONLY.
-- One nullable column on `PhaseGate` and one insert-only table. No existing
-- column changes; no row is rewritten. `track` is nullable because a learner who
-- has not chosen must not be recorded as having chosen — epic 30 writes the
-- first value.
--
-- Hand-written for the same reason as `20261213225000_add_srs_skill_dimension`:
-- `prisma migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- AlterTable
ALTER TABLE "PhaseGate" ADD COLUMN "track" TEXT;

-- CreateTable
CREATE TABLE "LearnerTrackHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "track" TEXT NOT NULL,
    "previousTrack" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearnerTrackHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LearnerTrackHistory_userId_createdAt_idx" ON "LearnerTrackHistory"("userId", "createdAt");

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP INDEX "LearnerTrackHistory_userId_createdAt_idx";
--   DROP TABLE "LearnerTrackHistory";
--   ALTER TABLE "PhaseGate" DROP COLUMN "track";
