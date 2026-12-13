-- Reviewed migration (Epic 27 / Story 27-6): widen the WordHskLevel key.
-- `@@id([wordId])` allowed one HSK level per word, so the generator emitted only
-- the lowest level and 99 valid multi-level tags never reached the database. The
-- key becomes the pair, which is additive to the row shape: no column is added,
-- dropped or retyped, and existing rows remain valid.
--
-- Hand-written because `prisma migrate dev` refuses to run on this repository
-- (an already-applied migration was edited afterwards; its only remedy is a reset).

-- DropPrimaryKey
ALTER TABLE "WordHskLevel" DROP CONSTRAINT "WordHskLevel_pkey";

-- AddPrimaryKey
ALTER TABLE "WordHskLevel" ADD CONSTRAINT "WordHskLevel_pkey" PRIMARY KEY ("wordId", "hskLevel");

-- Hand-written reversal (Prisma migrations are forward-only):
--   -- only safe while no word holds two levels:
--   ALTER TABLE "WordHskLevel" DROP CONSTRAINT "WordHskLevel_pkey";
--   ALTER TABLE "WordHskLevel" ADD CONSTRAINT "WordHskLevel_pkey" PRIMARY KEY ("wordId");
