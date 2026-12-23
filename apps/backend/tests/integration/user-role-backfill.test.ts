/**
 * @file apps/backend/tests/integration/user-role-backfill.test.ts
 * @description DB-backed proof for Epic 48 / Story 48-1: the `User.role` backfill. The migration
 * `20261223120000_add_user_role` sets `role` from the interim `isAdmin` flag on every existing row. This
 * suite runs the migration's own backfill statement (read from the migration file, not retyped) inside a
 * transaction that is rolled back, so the shared test branch keeps no changed rows. It also proves the
 * column default for a row created without a role.
 *
 * WRITES ROWS (inside a rolled-back transaction) -> opt-in with `RUN_DB_WRITE_TESTS=1`.
 */
import { readFileSync } from "node:fs";
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";

const MIGRATION_DIR = "20261223120000_add_user_role";
const ROLLBACK = new Error("rollback: backfill test leaves no rows behind");

/** The backfill statement exactly as the migration file writes it. */
function readBackfillStatement(): string {
  const sql = readFileSync(
    new URL(`../../prisma/migrations/${MIGRATION_DIR}/migration.sql`, import.meta.url),
    "utf8",
  );
  const statement = sql
    .split("\n")
    .filter((line) => line.startsWith('UPDATE "User"'))
    .join("\n");
  if (!statement) {
    throw new Error(`Failed to read backfill statement: no UPDATE "User" line in ${MIGRATION_DIR}`);
  }
  return statement;
}

describe.skipIf(!db.available || !writesAllowed)("User.role backfill (Story 48-1, DB)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("gives a row created without a role the LEARNER default", async () => {
    let observed: string | undefined;
    await prisma
      .$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: "story-48-1-default@test.invalid", passwordHash: "not-used" },
        });
        observed = (await tx.user.findUniqueOrThrow({ where: { id: user.id } })).role;
        throw ROLLBACK;
      })
      .catch((err: unknown) => {
        if (err !== ROLLBACK) throw err;
      });
    expect(observed).toBe("LEARNER");
  });

  it("backfills role ADMIN for isAdmin true and LEARNER for isAdmin false, and corrects a stale role", async () => {
    const statement = readBackfillStatement();
    let adminRole: string | undefined;
    let learnerRole: string | undefined;
    await prisma
      .$transaction(async (tx) => {
        // Simulate rows as they exist before the backfill: role at its default, one of them stale.
        const admin = await tx.user.create({
          data: {
            email: "story-48-1-admin@test.invalid",
            passwordHash: "not-used",
            isAdmin: true,
            role: "LEARNER",
          },
        });
        const learner = await tx.user.create({
          data: {
            email: "story-48-1-learner@test.invalid",
            passwordHash: "not-used",
            isAdmin: false,
            role: "ADMIN",
          },
        });

        await tx.$executeRawUnsafe(statement);

        adminRole = (await tx.user.findUniqueOrThrow({ where: { id: admin.id } })).role;
        learnerRole = (await tx.user.findUniqueOrThrow({ where: { id: learner.id } })).role;
        throw ROLLBACK;
      })
      .catch((err: unknown) => {
        if (err !== ROLLBACK) throw err;
      });
    expect(adminRole).toBe("ADMIN");
    expect(learnerRole).toBe("LEARNER");
  });

  it("leaves role equal to isAdmin on every existing row after the backfill", async () => {
    const statement = readBackfillStatement();
    let mismatches: number | undefined;
    await prisma
      .$transaction(async (tx) => {
        await tx.$executeRawUnsafe(statement);
        const rows = await tx.$queryRawUnsafe<{ count: bigint }[]>(
          `SELECT COUNT(*)::bigint AS count FROM "User" WHERE ("isAdmin" = true) <> ("role" = 'ADMIN'::"UserRole")`,
        );
        mismatches = Number(rows[0]?.count ?? -1);
        throw ROLLBACK;
      })
      .catch((err: unknown) => {
        if (err !== ROLLBACK) throw err;
      });
    expect(mismatches).toBe(0);
  });
});
