-- CreateEnum
CREATE TYPE "BridgeTier" AS ENUM ('tier_1_recognition', 'tier_2_handwriting', 'tier_3_grammar', 'tier_4_unseen_hsk');

-- CreateEnum
CREATE TYPE "BridgeUnlockStatus" AS ENUM ('active', 'locked_pending_recognition', 'completed');

-- CreateTable
CREATE TABLE "PathTransitionEvent" (
    "transition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "from_track" TEXT NOT NULL,
    "to_track" TEXT NOT NULL,
    "target_hsk_level" INTEGER NOT NULL,
    "carried_audio_count" INTEGER NOT NULL,
    "carried_recognition_count" INTEGER NOT NULL,
    "daily_bridge_cap" INTEGER NOT NULL DEFAULT 10,
    "triggered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMP(3),

    CONSTRAINT "PathTransitionEvent_pkey" PRIMARY KEY ("transition_id")
);

-- CreateTable
CREATE TABLE "BridgeQueueItem" (
    "bridge_item_id" TEXT NOT NULL,
    "transition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "tier" "BridgeTier" NOT NULL,
    "language_item_id" TEXT,
    "grammar_pattern_id" TEXT,
    "unlock_status" "BridgeUnlockStatus" NOT NULL DEFAULT 'active',
    "scheduled_day_offset" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BridgeQueueItem_pkey" PRIMARY KEY ("bridge_item_id")
);

-- CreateIndex
CREATE INDEX "PathTransitionEvent_user_id_triggered_at_idx" ON "PathTransitionEvent"("user_id", "triggered_at");

-- CreateIndex
CREATE INDEX "BridgeQueueItem_user_id_unlock_status_idx" ON "BridgeQueueItem"("user_id", "unlock_status");

-- CreateIndex
CREATE INDEX "BridgeQueueItem_transition_id_idx" ON "BridgeQueueItem"("transition_id");

-- AddForeignKey
ALTER TABLE "BridgeQueueItem" ADD CONSTRAINT "BridgeQueueItem_transition_id_fkey" FOREIGN KEY ("transition_id") REFERENCES "PathTransitionEvent"("transition_id") ON DELETE CASCADE ON UPDATE CASCADE;

