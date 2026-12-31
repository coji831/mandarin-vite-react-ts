-- AlterTable
ALTER TABLE "ExamAttempt" ADD COLUMN     "misses" JSONB,
ADD COLUMN     "sittingId" TEXT;

-- CreateIndex
CREATE INDEX "ExamAttempt_userId_sittingId_idx" ON "ExamAttempt"("userId", "sittingId");
