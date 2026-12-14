-- Reviewed migration (Epic 28 / Story 28.9): the Character frequencyRank index.
-- Additive only: one index, no column, no constraint, no row rewrite.
-- Hand-written for the same reason as the Epic 27 migrations: `prisma migrate dev`
-- refuses to run on this repository (an already-applied migration was edited afterwards).
CREATE INDEX "Character_frequencyRank_idx" ON "Character"("frequencyRank");

-- Hand-written reversal (Prisma migrations are forward-only; prove it on a scratch DB):
--   DROP INDEX "Character_frequencyRank_idx";
