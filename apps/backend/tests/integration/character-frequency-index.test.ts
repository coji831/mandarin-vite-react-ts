/**
 * @file apps/backend/tests/integration/character-frequency-index.test.ts
 * @description READ-ONLY guard for Epic 28 / Story 28.9.
 *
 * The `Character.frequencyRank` index is hand-written in
 * `20261214120000_add_character_frequency_rank_index`. This test pins the index
 * shape through `pg_indexes` and proves the Core-300 query works as specified:
 * 300 rows, non-null, ascending `frequencyRank` (ranks 1..300 of the 2,971
 * non-null ranks today). No rows are written and no Core-300 table exists.
 *
 * Requires a reachable database; skipped when none is configured.
 */
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();

describe.skipIf(!db.available)("Character frequencyRank index (Story 28.9)", () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  it("indexes Character(frequencyRank) via Character_frequencyRank_idx", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'Character'
        AND indexname = 'Character_frequencyRank_idx'
    `;

    expect(rows).toHaveLength(1);
    expect(rows[0].indexdef).toContain('ON public."Character"');
    expect(rows[0].indexdef).toContain('USING btree ("frequencyRank")');
  });

  it("returns the Core-300 by query: 300 non-null ascending frequencyRank rows", async () => {
    const rows = await prisma.$queryRaw<Array<{ frequencyRank: number | null }>>`
      SELECT "id", "glyph", "frequencyRank"
      FROM "Character"
      WHERE "frequencyRank" IS NOT NULL
      ORDER BY "frequencyRank" ASC
      LIMIT 300
    `;

    expect(rows).toHaveLength(300);
    expect(rows.every((row) => row.frequencyRank !== null)).toBe(true);
    const ranks = rows.map((row) => row.frequencyRank as number);
    expect(ranks).toEqual(Array.from({ length: 300 }, (_, index) => index + 1));
  });
});
