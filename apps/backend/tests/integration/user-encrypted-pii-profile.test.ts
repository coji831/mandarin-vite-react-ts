/**
 * @file apps/backend/tests/integration/user-encrypted-pii-profile.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-3:
 *   - `User.encrypted_pii_profile` exists as a nullable TEXT column, added by the additive migration;
 *   - `User.id` stays the sole primary key, so the encrypted column is not part of the pseudonymous id;
 *   - the staging seed PII assertion passes against the seeded test-branch rows (the two dev-only
 *     test users), read through the Prisma client that the app uses.
 *
 *   Read-only: this suite writes no rows. No `describe.skipIf`: an unreachable test database fails it.
 */

import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import {
  assertStagingSeedHasNoRawPii,
  findRawPiiViolations,
  STAGING_SEED_USERS,
} from "../../prisma/staging-seed-pii.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 48-3 suite");
}

describe("User.encrypted_pii_profile and the staging seed PII assertion (Epic 48 / Story 48-3, DB)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("adds encrypted_pii_profile to User as a nullable text column", async () => {
    const rows = await prisma.$queryRaw<{ data_type: string; is_nullable: string }[]>`
      SELECT data_type, is_nullable FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'User'
        AND column_name = 'encrypted_pii_profile'`;
    expect(rows).toEqual([{ data_type: "text", is_nullable: "YES" }]);
  });

  it("keeps User.id as the sole primary key, separate from the encrypted column", async () => {
    const pkRows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT kcu.column_name FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
      WHERE tc.table_schema = current_schema() AND tc.table_name = 'User'
        AND tc.constraint_type = 'PRIMARY KEY'`;
    expect(pkRows.map((row) => row.column_name)).toEqual(["id"]);

    const idRows = await prisma.$queryRaw<{ is_nullable: string }[]>`
      SELECT is_nullable FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'id'`;
    expect(idRows).toEqual([{ is_nullable: "NO" }]);
  });

  it("the staging seed assertion passes against the seeded test-branch rows", async () => {
    const emails = STAGING_SEED_USERS.map((user) => user.email);
    const rows = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: { email: true, displayName: true, encryptedPiiProfile: true },
    });

    expect(rows.map((row) => row.email).sort()).toEqual([...emails].sort());
    expect(findRawPiiViolations(rows)).toEqual([]);
    expect(() => assertStagingSeedHasNoRawPii(rows)).not.toThrow();
  });
});
