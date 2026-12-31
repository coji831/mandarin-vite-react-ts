-- CreateTable
CREATE TABLE "QuickTestQuestion" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "wordId" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctOptionId" TEXT NOT NULL,
    "content_hash" CHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuickTestQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuickTestSubmit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "marks" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "undoneAt" TIMESTAMP(3),

    CONSTRAINT "QuickTestSubmit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QuickTestQuestion_position_key" ON "QuickTestQuestion"("position");

-- CreateIndex
CREATE INDEX "QuickTestSubmit_userId_createdAt_idx" ON "QuickTestSubmit"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "QuickTestQuestion" ADD CONSTRAINT "QuickTestQuestion_wordId_fkey" FOREIGN KEY ("wordId") REFERENCES "Word"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuickTestSubmit" ADD CONSTRAINT "QuickTestSubmit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

