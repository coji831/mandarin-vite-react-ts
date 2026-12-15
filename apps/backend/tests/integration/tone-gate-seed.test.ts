/**
 * @file apps/backend/tests/integration/tone-gate-seed.test.ts
 * @description DB-backed proof for Epic 29 / Story 29.1: the 20-drill dataset
 *   syncs through the hash-gated pipeline idempotently (second run inserts 0)
 *   and the 6 sandhi `TonePair` rows stay untouched.
 *
 * Writes are opt-in via `RUN_DB_WRITE_TESTS=1` (same guard as
 * `learner-track.test.ts`) and skipped when no database is reachable.
 */
import { describe, it, expect, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { syncTable, toneGateDrillCfg } from "../../prisma/sync-helpers.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DRILL_FILE = path.resolve(__dirname, "../../../../content/seed/phase2/tone-gate-drills.json");
const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const silent = { log: () => {} };

describe.skipIf(!db.available || !writesAllowed)("tone-gate drill seed (Story 29-1, DB)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("syncs exactly 20 drills, inserts 0 on a second run, and leaves TonePair at 6", async () => {
    const rows = JSON.parse(fs.readFileSync(DRILL_FILE, "utf-8")) as Array<Record<string, unknown>>;

    await syncTable(prisma, toneGateDrillCfg, rows, silent);
    const second = await syncTable(prisma, toneGateDrillCfg, rows, silent);

    expect(second.inserted).toBe(0);
    expect(second.updated).toBe(0);
    expect(second.reconciled).toBe(0);
    expect(second.unchanged).toBe(20);
    expect(await prisma.toneGateDrill.count()).toBe(20);
    expect(await prisma.tonePair.count()).toBe(6);
  });
});
