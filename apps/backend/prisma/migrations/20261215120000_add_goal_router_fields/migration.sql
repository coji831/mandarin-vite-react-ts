-- Reviewed migration (Epic 30 / Story 30-2): ADDITIVE-ONLY.
-- Five nullable columns on `PhaseGate` for goal-router state (Q4 option A1).
-- No existing column is dropped, renamed or re-typed; no row is rewritten.
-- All five are nullable with no default, so existing rows read null ("no goal
-- chosen yet") and `track` stays the sole column written by the track writer.
--
-- Hand-written for the same reason as the Epic 27/28/29 migrations:
-- `prisma migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- AlterTable
ALTER TABLE "PhaseGate"
    ADD COLUMN "weeklyStudyHours" INTEGER,
    ADD COLUMN "syllabusPreference" TEXT,
    ADD COLUMN "goalObjective" TEXT,
    ADD COLUMN "goalHorizon" TEXT,
    ADD COLUMN "handwritingTolerance" TEXT;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "PhaseGate"
--     DROP COLUMN "weeklyStudyHours",
--     DROP COLUMN "syllabusPreference",
--     DROP COLUMN "goalObjective",
--     DROP COLUMN "goalHorizon",
--     DROP COLUMN "handwritingTolerance";
