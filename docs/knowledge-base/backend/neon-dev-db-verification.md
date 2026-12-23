---
purpose: "Verify hand-written Prisma migrations and hash-gated seed idempotency against the Neon dev branch without destructive cleanup — migrate status/deploy, row-defaults check, seed ×2, verify:counts/pipeline, RUN_DB_WRITE_TESTS integration tests"
status: active
last-verified: 2026-12-22
type: guide
---

# Neon Dev-Branch DB Verification for Hand-Written Migrations and Seed Idempotency

> **Correction (2026-12-22):** integration write tests (`RUN_DB_WRITE_TESTS=1`) no longer run against the dev branch. They run against the Neon `test` branch, supplied as `TEST_DATABASE_URL`, which `tests/setup.ts` copies into `DATABASE_URL` for the run. Setup, the test-branch commands and the reset procedure: [Test Database (Neon branch `test`)](../../guides/setup/database.md#test-database-neon-branch-test). The dev-branch migrate and seed steps below still apply to dev. The "dedicated test database" follow-up at the end is resolved by the `test` branch.

**Category:** Database Verification
**Last Updated:** December 14, 2026
**Difficulty:** Intermediate

## Problem

Epic 29 landed two hand-written additive Prisma migrations (`20261214121000_add_tone_gate_drill`,
`20261214122000_add_tone_gate_passed`) and a new hash-gated seed table (`ToneGateDrill`, 20 inert
drills). The DB-dependent acceptance criteria — seeded-table count = 20 and seed idempotency (29-1),
migration apply plus existing-row defaults (29-2) — could not be ticked from unit tests alone. The
repo has **no dedicated test database** in this environment, `prisma migrate dev` refuses on this
repository, and `.env.local` points at the Neon **dev** branch (isolated from prod). On top of that,
`db:verify:counts` exited 1 for a reason unrelated to the change: the dev `User` count read 12
against an expected 2.

## Root Cause

1. **No local/test Postgres.** The integration helper (`apps/backend/tests/integration/helpers/db.ts`)
   expects a dedicated seeded test database and warns never to point write tests at dev/prod; none is
   provisioned here, so DB proof has to run against the reachable Neon dev branch under an explicit
   owner direction, with `prisma migrate deploy` only.
2. **Hand-written migrations.** `prisma migrate dev` refuses on this repo, so migrations are additive
   SQL files with a commented reversal, validated by `prisma validate` and schema/migration assertion
   tests — applying them for real is a separate, `deploy`-only step.
3. **Hash-gated seed** — the second `db:seed` run is the idempotency proof, not the first: only
   `0 inserted, N unchanged` shows `syncTable` recomputed the same hashes and wrote nothing.
4. **Write tests are opt-in.** Every DB-write integration suite is gated on
   `RUN_DB_WRITE_TESTS=1` (and `checkDatabase()` reachability), so without the env flag the suite
   silently skips and proves nothing.
5. **Pre-existing dev drift.** The dev branch already carried a `User` row count of 12 vs the expected
   2 before Epic 29; the failure is not caused by the change and is not yours to clean up.

## Solution

Run the DB proof in this order (all from repo root unless noted; results are the 2026-12-14 Epic 29
run):

1. **Inspect, then deploy — never `migrate dev` or `migrate reset`.**
   `npx prisma migrate status` (from `apps/backend`) reported 2 pending migrations; then
   `npm run db:migrate:deploy --workspace=@mandarin/backend` exited 0 (both applied) and a re-run of
   `prisma migrate status` exited 0 with `Database schema is up to date!`.
2. **Prove the migration changed what it claims.** Query `information_schema` (type/default/nullable)
   and read existing rows: `PhaseGate.toneGatePassed` is boolean NOT NULL default `false`,
   `toneGatePassedAt` is a nullable timestamp, and all 6 existing `PhaseGate` rows read
   `toneGatePassed = false` / `toneGatePassedAt = null`.
3. **Seed twice and compare the second run.** `npm run db:seed --workspace=@mandarin/backend` exited 0
   both times; the second run printed
   `ToneGateDrill: 0 inserted, 0 updated, 0 reconciled, 20 unchanged` and
   `TonePair: 0 inserted, 0 updated, 0 reconciled, 6 unchanged`. Direct counts read
   `ToneGateDrill` = 20, `TonePair` = 6.
4. **Run the gates that read the DB.**
   `npm run db:verify:counts --workspace=@mandarin/backend` exited 1: 26/27 table counts and all
   manifest/Epic 29 checks passed (`ToneGateDrill 20`, `TonePair 6`, manifest entry 20); the sole ❌
   was the pre-existing `User` drift (observed 12, expected 2, diff 10).
   `npm run db:verify:pipeline:phase2 --workspace=@mandarin/backend` exited 0 with
   `PASS: 31/31 | FAIL: 0` (including `P2: tone-gate-drills.json`).
5. **Run the gated write test with the flag on** (from `apps/backend`):
   `RUN_DB_WRITE_TESTS=1 npx vitest run --config vitest.integration.config.ts tests/integration/tone-gate-seed.test.ts`
   → 1 file, 1 test passed, exit 0 (asserts second `syncTable` inserts 0, `ToneGateDrill` = 20,
   `TonePair` = 6). `tests/integration/foundations-service.test.ts` passed 4/4.
6. **Read an unrelated red row as not-your-failure.** Record the `User 12 vs expected 2` discrepancy
   verbatim in the story verification table and leave it untouched — no `migrate reset`, no `DELETE`,
   no pruning. The write-test gate (`RUN_DB_WRITE_TESTS=1`, `describe.skipIf(!db.available ||
!writesAllowed)`) stays the default protection against accidental writes.

## Impact

- Stories 29-1 and 29-2 could move to `completed` honestly: the migration applied, existing rows read
  the column defaults, the seeded count is 20 and a second seed run inserted 0, all recorded in the
  [29-1 implementation doc](../../issue-implementation/epic-29-shared-pinyin-tone-gate/story-29-1-minimal-pair-dataset.md)
  and the [29-2 implementation doc](../../issue-implementation/epic-29-shared-pinyin-tone-gate/story-29-2-tone-gate-field-and-thresholds.md).
- The 6 sandhi `TonePair` rows were proven untouched; the new `ToneGateDrill` rows are inert reference
  data read via Prisma (`ToneGateRepository.findAllDrills`) through `GET /v1/tone-gate/drills`.
- The verification is additive and repeatable: `migrate deploy` is idempotent, the seed is hash-gated,
  and no destructive operation was needed on the shared dev branch.
- Caveat recorded in the story docs: the in-repo helper comment says never point integration tests at
  dev/prod; the owner direction explicitly authorised the isolated Neon **dev** branch for these
  read/write checks, and the write suite ran only with `RUN_DB_WRITE_TESTS=1`.

## Alternatives

- **`prisma migrate dev` / `prisma migrate reset`** — `migrate dev` refuses on this repo and reset is
  destructive; rejected. Deploy-only is the additive path matching production (`railway.toml`
  `preDeployCommand`).
- **`prisma db push`** — bypasses migration history and would leave a fresh deployment missing the
  columns; forbidden by the migration rule in `docs/guides/setup/database.md`.
- **Leave the DB-dependent ACs unticked and defer** — honest but blocks stories that are otherwise
  complete; rejected once the owner authorised the dev-branch verification.
- **Clean up the `User` drift to make `db:verify:counts` green** — destructive and unrelated to Epic
  29; rejected. The red row is recorded as pre-existing dev-DB drift.
- **Provision a dedicated test database** — the cleaner long-term fix, still the documented target of
  `tests/integration/helpers/db.ts`; not available in this environment, so it remains a follow-up.

See also: [Seed Pipeline Guide](../../guides/data/seed-pipeline.md),
[Epic 29 — Shared Pinyin & Tone Gate](../../issue-implementation/epic-29-shared-pinyin-tone-gate/README.md),
[HSK Dataset Verification](../data/hsk-dataset-verification.md).
