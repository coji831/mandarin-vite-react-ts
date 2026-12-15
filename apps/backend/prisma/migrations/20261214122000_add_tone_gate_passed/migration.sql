-- Reviewed migration (Epic 29 / Story 29-2): ADDITIVE-ONLY.
-- Two columns on `PhaseGate`: `toneGatePassed` (BOOLEAN NOT NULL DEFAULT false)
-- and `toneGatePassedAt` (nullable TIMESTAMP). No existing column is dropped,
-- renamed or re-typed; no row is rewritten. The default keeps every existing
-- learner unpassed until the gate orchestrator (Story 29.3) writes the pass —
-- enforcement is server-side (BM-3 `tone_gate_passed`), never a client flag.
--
-- Hand-written for the same reason as the Epic 27/28 migrations:
-- `prisma migrate dev` refuses to run on this repository (an already-applied
-- migration was edited afterwards, and it offers only a reset).

-- AlterTable
ALTER TABLE "PhaseGate"
    ADD COLUMN "toneGatePassed" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "toneGatePassedAt" TIMESTAMP(3);

-- Hand-written reversal (Prisma migrations are forward-only; run against a scratch DB to prove it):
--   ALTER TABLE "PhaseGate" DROP COLUMN "toneGatePassedAt";
--   ALTER TABLE "PhaseGate" DROP COLUMN "toneGatePassed";
