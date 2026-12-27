-- CreateTable
CREATE TABLE "SessionRun" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "itemIndex" INTEGER NOT NULL DEFAULT 0,
    "step" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SessionRun_userId_key" ON "SessionRun"("userId");

-- AddForeignKey
ALTER TABLE "SessionRun" ADD CONSTRAINT "SessionRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

