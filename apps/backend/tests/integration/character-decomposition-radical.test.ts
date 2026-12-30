/**
 * @file apps/backend/tests/integration/character-decomposition-radical.test.ts
 * @description DB-backed test for CharactersRepository.findRadicalGlyphs, which backs the
 * `isRadical` flag on GET /v1/characters/:glyph/decomposition (Epic 54 / Story 54-4).
 * It inserts its own Radical row, so it needs no seed, and removes the row afterwards.
 *
 * Run via: cd apps/backend && npm run test:integration
 * When no DB is reachable the suite is skipped.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { CharactersRepository } from "../../src/modules/characters/repositories/CharactersRepository.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();

/** A test-only radical; the glyph is rare enough not to clash with the curated 20. */
const TEST_RADICAL = {
  id: "rad_9954",
  glyph: "龘",
  namePinyin: "tà",
  meaning: "test radical",
  strokeCount: 32,
};

describe.skipIf(!db.available)("CharactersRepository.findRadicalGlyphs (integration, DB)", () => {
  let repository: CharactersRepository;

  beforeAll(async () => {
    repository = new CharactersRepository();
    await prisma.radical.deleteMany({ where: { id: TEST_RADICAL.id } });
    await prisma.radical.create({ data: TEST_RADICAL });
  });

  afterAll(async () => {
    await prisma.radical.deleteMany({ where: { id: TEST_RADICAL.id } });
    await disconnectDatabase();
  });

  it("returns only the glyphs that are curated radicals", async () => {
    const found = await repository.findRadicalGlyphs([TEST_RADICAL.glyph, "吗", "龍"]);

    expect(found).toEqual([TEST_RADICAL.glyph]);
  });

  it("returns an empty list for no glyphs without querying", async () => {
    expect(await repository.findRadicalGlyphs([])).toEqual([]);
  });
});
