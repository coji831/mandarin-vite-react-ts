
-- CreateTable
CREATE TABLE "NudgePreference" (
    "userId" TEXT NOT NULL,
    "optedIn" BOOLEAN NOT NULL DEFAULT false,
    "timeZone" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NudgePreference_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "NudgePreference" ADD CONSTRAINT "NudgePreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

