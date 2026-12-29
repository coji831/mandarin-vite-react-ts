-- AlterTable
ALTER TABLE "User" ADD COLUMN     "startSkippedAt" TIMESTAMP(3),
ADD COLUMN     "toneCheckSkippedAt" TIMESTAMP(3);
