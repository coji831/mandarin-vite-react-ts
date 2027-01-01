-- CreateTable
CREATE TABLE "HskGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HskGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HskGoal_userId_key" ON "HskGoal"("userId");

-- AddForeignKey
ALTER TABLE "HskGoal" ADD CONSTRAINT "HskGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
