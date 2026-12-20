-- Reviewed migration (Epic 40 / Story 40-6): ADDITIVE-ONLY.
-- One nullable column on `PhaseGate`: `pivotPreviewAcknowledgedAt` (TIMESTAMP(3), NULL).
-- No existing column is dropped, renamed or re-typed; no row is rewritten. NULL keeps
-- every existing learner unacknowledged, so the pivot is not effective for anyone
-- until the learner acknowledges the preview (`pivoted` = eligible && acknowledged).
--
-- Hand-written for the same reason as the Epic 29 migrations: `prisma migrate dev`
-- refuses to run on this repository (an already-applied migration was edited afterwards).
-- Not applied to any remote or shared database; local test setup only.

-- AlterTable
ALTER TABLE "PhaseGate"
    ADD COLUMN "pivotPreviewAcknowledgedAt" TIMESTAMP(3);

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "PhaseGate" DROP COLUMN "pivotPreviewAcknowledgedAt";
