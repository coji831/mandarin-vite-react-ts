/**
 * @file apps/backend/tests/integration/srs-skill-dimension.test.ts
 * @description READ-ONLY regression guard for Epic 27 / Story 27-1.
 *
 * The widened `SrsCardState` unique key is `NULLS NOT DISTINCT`, a clause Prisma
 * cannot express, so it lives only in the hand-written migration
 * `20261213225000_add_srs_skill_dimension`. If anyone regenerates that migration
 * (or `migrate dev` rewrites it), the clause disappears and duplicate legacy
 * rows — `(userId, itemType, itemId, NULL)` — become insertable again. This test
 * fails in that case, without writing a row or assuming seed data.
 *
 * Requires a reachable database; skipped when none is configured.
 */
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();

describe.skipIf(!db.available)("SrsCardState skill dimension key (Story 27-1)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("indexes (userId, itemType, itemId, skillDimension) with NULLS NOT DISTINCT", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexdef: string }>>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'SrsCardState'
        AND indexname = 'SrsCardState_userId_itemType_itemId_skillDimension_key'
    `;

    expect(rows).toHaveLength(1);
    expect(rows[0].indexdef).toContain('"skillDimension"');
    expect(rows[0].indexdef.toUpperCase()).toContain("NULLS NOT DISTINCT");
  });

  it("keeps skillDimension nullable so legacy rows stay valid", async () => {
    const rows = await prisma.$queryRaw<Array<{ is_nullable: string }>>`
      SELECT is_nullable FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'SrsCardState'
        AND column_name = 'skillDimension'
    `;

    expect(rows).toHaveLength(1);
    expect(rows[0].is_nullable).toBe("YES");
  });

  it("no longer carries the three-column unique key", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'SrsCardState'
        AND indexname = 'SrsCardState_userId_itemType_itemId_key'
    `;

    expect(rows).toHaveLength(0);
  });
});
