-- Reviewed migration (Epic 27 / Story 27-1): ADDITIVE-ONLY.
-- One nullable column on `SrsCardState` and a widened unique key. NO existing
-- column is dropped, renamed or re-typed; `ReviewItem` is untouched and stays
-- the live legacy writer for Phase-1 item types. No backfill, no row rewrite.
--
-- WHY THIS FILE IS HAND-WRITTEN: `prisma migrate dev` cannot be used on this
-- repository — it refuses to run because an already-applied migration
-- (`20260626000000_add_radical_progress`) was edited after it was applied, and
-- its only offered remedy is `migrate reset` (drops all data). The repo already
-- carries reviewed hand-written migrations for the same reason
-- (see `20260821175536_add_srs_card_state`, which must emit CREATE EXTENSION).
--
-- WHY `NULLS NOT DISTINCT`: Postgres treats NULL as distinct inside a unique
-- index, so a plain four-column unique would accept unlimited
-- `(userId, itemType, itemId, NULL)` rows — the exact duplicate the key exists
-- to prevent. Prisma cannot express the clause, so it is appended here.
-- Requires PostgreSQL >= 15 (Neon satisfies this). The read-only integration
-- test `tests/integration/srs-skill-dimension.test.ts` fails if this clause is
-- ever lost, and `prisma migrate diff --from-migrations --to-schema-datamodel`
-- must stay empty.

-- AlterTable
ALTER TABLE "SrsCardState" ADD COLUMN "skillDimension" TEXT;

-- DropIndex
DROP INDEX "SrsCardState_userId_itemType_itemId_key";

-- CreateIndex
CREATE UNIQUE INDEX "SrsCardState_userId_itemType_itemId_skillDimension_key"
    ON "SrsCardState"("userId", "itemType", "itemId", "skillDimension") NULLS NOT DISTINCT;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP INDEX "SrsCardState_userId_itemType_itemId_skillDimension_key";
--   CREATE UNIQUE INDEX "SrsCardState_userId_itemType_itemId_key" ON "SrsCardState"("userId", "itemType", "itemId");
--   ALTER TABLE "SrsCardState" DROP COLUMN "skillDimension";
