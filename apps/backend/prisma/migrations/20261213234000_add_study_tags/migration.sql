-- Reviewed migration (Epic 27 / Story 27-7): the three study tags.
-- Additive only: three columns with defaults, three indexes, no row rewrite.
--   Character.isHskHandwritingSubset  - the syllabus writing list, scoped to L1-2
--   Word.casualSpokenRank             - DERIVED from frequencyRank (top 200)
--   Word.isFoundationalAnchor         - the top-100 foundation anchors
-- Hand-written for the same reason as the other Epic 27 migrations:
-- `prisma migrate dev` refuses to run on this repository.

-- AlterTable
ALTER TABLE "Character" ADD COLUMN "isHskHandwritingSubset" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Word" ADD COLUMN "casualSpokenRank" INTEGER;

-- AlterTable
ALTER TABLE "Word" ADD COLUMN "isFoundationalAnchor" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Character_isHskHandwritingSubset_idx" ON "Character"("isHskHandwritingSubset");

-- CreateIndex
CREATE INDEX "Word_casualSpokenRank_idx" ON "Word"("casualSpokenRank");

-- CreateIndex
CREATE INDEX "Word_isFoundationalAnchor_idx" ON "Word"("isFoundationalAnchor");

-- Hand-written reversal (Prisma migrations are forward-only):
--   DROP INDEX "Word_isFoundationalAnchor_idx";
--   DROP INDEX "Word_casualSpokenRank_idx";
--   DROP INDEX "Character_isHskHandwritingSubset_idx";
--   ALTER TABLE "Word" DROP COLUMN "isFoundationalAnchor";
--   ALTER TABLE "Word" DROP COLUMN "casualSpokenRank";
--   ALTER TABLE "Character" DROP COLUMN "isHskHandwritingSubset";
