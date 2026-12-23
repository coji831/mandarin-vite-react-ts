-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'LEARNER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'LEARNER';

-- Backfill (Epic 48 / Story 48-1): every existing row takes its role from the interim isAdmin flag.
-- Prisma's diff emits DDL only, so this data step is written by hand, as in the other additive
-- migrations that carry data steps. Idempotent: re-running it yields the same roles.
UPDATE "User" SET "role" = CASE WHEN "isAdmin" THEN 'ADMIN'::"UserRole" ELSE 'LEARNER'::"UserRole" END;
