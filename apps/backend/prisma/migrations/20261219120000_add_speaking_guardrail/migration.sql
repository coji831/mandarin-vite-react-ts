-- Reviewed migration (Epic 37 / Story 37-1): ADDITIVE-ONLY.
-- Three new tables for the speaking guardrail: the per-user session log
-- (idempotent on "clientLogId" per user, indexed by UTC ISO week), the
-- per-user weekly target override and the once-per-week nudge ledger. No
-- existing table, column or row is touched. Each table references "User"
-- with ON DELETE CASCADE.
--
-- Hand-written for the same reason as the Epic 27-34 migrations: `prisma
-- migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- CreateTable
CREATE TABLE "SpeakingLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionType" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "promptId" TEXT,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "isoWeekKey" TEXT NOT NULL,
    "clientLogId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpeakingLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeakingTarget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetMinutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpeakingTarget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpeakingNudge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "isoWeekKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpeakingNudge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpeakingLog_userId_clientLogId_key" ON "SpeakingLog"("userId", "clientLogId");

-- CreateIndex
CREATE INDEX "SpeakingLog_userId_isoWeekKey_idx" ON "SpeakingLog"("userId", "isoWeekKey");

-- CreateIndex
CREATE UNIQUE INDEX "SpeakingTarget_userId_key" ON "SpeakingTarget"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SpeakingNudge_userId_kind_isoWeekKey_key" ON "SpeakingNudge"("userId", "kind", "isoWeekKey");

-- AddForeignKey
ALTER TABLE "SpeakingLog" ADD CONSTRAINT "SpeakingLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeakingTarget" ADD CONSTRAINT "SpeakingTarget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeakingNudge" ADD CONSTRAINT "SpeakingNudge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   DROP TABLE "SpeakingNudge";
--   DROP TABLE "SpeakingTarget";
--   DROP TABLE "SpeakingLog";
