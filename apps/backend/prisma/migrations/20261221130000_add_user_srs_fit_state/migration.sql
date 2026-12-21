-- Epic 45 / Story 45-05: ADDITIVE-ONLY.
-- Two nullable columns on `UserSrsParams` recording the last successful fit
-- (`fittedAt`, `reviewCountAtFit`). Both are NULL until the first fit, so no
-- existing row is rewritten and no column is dropped, renamed or re-typed.
--
-- Generated with `prisma migrate diff --from-schema <HEAD schema> --to-schema
-- prisma/schema.prisma --script` (offline; no database required).

-- AlterTable
ALTER TABLE "UserSrsParams" ADD COLUMN     "fittedAt" TIMESTAMP(3),
ADD COLUMN     "reviewCountAtFit" INTEGER;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "UserSrsParams"
--     DROP COLUMN "reviewCountAtFit",
--     DROP COLUMN "fittedAt";
