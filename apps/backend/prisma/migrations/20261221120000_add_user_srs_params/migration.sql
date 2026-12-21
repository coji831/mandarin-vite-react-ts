-- Epic 45 / Story 45-01: ADDITIVE-ONLY.
-- Three ts-fsrs Card columns on `SrsCardState` (difficulty, elapsedDays,
-- scheduledDays) with DEFAULTs so every existing row stays valid without a
-- backfill, plus the new per-user `UserSrsParams` table. `stabilityDays`,
-- `state` and `lapses` already exist and are reused, not re-added. No existing
-- column is dropped, renamed or re-typed, and no row is rewritten.
--
-- Generated with `prisma migrate diff --from-schema <HEAD schema> --to-schema
-- prisma/schema.prisma --script` (offline; no database required).

-- AlterTable
ALTER TABLE "SrsCardState" ADD COLUMN     "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "elapsedDays" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "scheduledDays" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "UserSrsParams" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fsrsVersion" TEXT NOT NULL,
    "requestRetention" DOUBLE PRECISION NOT NULL DEFAULT 0.9,
    "weights" JSONB,
    "source" TEXT NOT NULL DEFAULT 'default',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSrsParams_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserSrsParams_userId_key" ON "UserSrsParams"("userId");

-- AddForeignKey
ALTER TABLE "UserSrsParams" ADD CONSTRAINT "UserSrsParams_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "UserSrsParams" DROP CONSTRAINT "UserSrsParams_userId_fkey";
--   DROP TABLE "UserSrsParams";
--   ALTER TABLE "SrsCardState"
--     DROP COLUMN "scheduledDays",
--     DROP COLUMN "elapsedDays",
--     DROP COLUMN "difficulty";
