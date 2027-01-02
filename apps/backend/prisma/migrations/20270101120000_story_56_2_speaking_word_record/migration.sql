-- Epic 56 / Story 56-2: per-word heard and said records.
-- ADDITIVE-ONLY: creates one new table; no existing column or row is touched.
-- Reversal (manual):
--   DROP TABLE "SpeakingWordRecord";

-- CreateTable
CREATE TABLE "SpeakingWordRecord" (
    "userId" TEXT NOT NULL,
    "wordId" TEXT NOT NULL,
    "heardAt" TIMESTAMP(3),
    "saidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpeakingWordRecord_pkey" PRIMARY KEY ("userId","wordId")
);

-- AddForeignKey
ALTER TABLE "SpeakingWordRecord" ADD CONSTRAINT "SpeakingWordRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpeakingWordRecord" ADD CONSTRAINT "SpeakingWordRecord_wordId_fkey" FOREIGN KEY ("wordId") REFERENCES "Word"("id") ON DELETE CASCADE ON UPDATE CASCADE;
