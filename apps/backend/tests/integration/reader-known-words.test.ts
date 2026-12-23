/**
 * @file apps/backend/tests/integration/reader-known-words.test.ts
 * @description DB-backed proof for Epic 27 / Story 27-8: the library's known-word
 * decision reads the same projection the gate reads, and a learner with no rows
 * is distinguishable (the cold-start fallback signal).
 *
 * WRITES ROWS -> opt-in with `RUN_DB_WRITE_TESTS=1`; real users created and
 * deleted, projection rows cleaned up.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ReadersRepository } from "../../src/modules/readers/repositories/ReadersRepository.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { ReviewService } from "../../src/modules/review/services/ReviewService.js";
import { deriveKnownWordIds } from "../../src/modules/readers/services/knownWords.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const STUDIED_EMAIL = "integration-test-epic27-reader@example.invalid";
const COLD_EMAIL = "integration-test-epic27-reader-cold@example.invalid";

describe.skipIf(!db.available || !writesAllowed)("reader known words (Story 27-8, DB)", () => {
  const readers = new ReadersRepository();
  const review = new ReviewService(new ReviewRepository(), {
    recordWithin: async () => undefined,
  } as never);
  let studiedUser = "";
  let coldUser = "";

  beforeAll(async () => {
    const [studied, cold] = await Promise.all([
      prisma.user.upsert({
        where: { email: STUDIED_EMAIL },
        update: {},
        create: { email: STUDIED_EMAIL, passwordHash: "not-a-real-hash" },
        select: { id: true },
      }),
      prisma.user.upsert({
        where: { email: COLD_EMAIL },
        update: {},
        create: { email: COLD_EMAIL, passwordHash: "not-a-real-hash" },
        select: { id: true },
      }),
    ]);
    studiedUser = studied.id;
    coldUser = cold.id;
  });

  afterAll(async () => {
    for (const userId of [studiedUser, coldUser]) {
      await prisma.srsCardState.deleteMany({ where: { userId } });
      await prisma.characterProgress.deleteMany({ where: { userId } });
    }
    await prisma.user.deleteMany({ where: { email: { in: [STUDIED_EMAIL, COLD_EMAIL] } } });
    await disconnectDatabase();
  });

  it("marks a word known once every character carries recognition", async () => {
    await prisma.srsCardState.deleteMany({ where: { userId: studiedUser } });
    await prisma.characterProgress.deleteMany({ where: { userId: studiedUser } });

    const link = await prisma.wordCharacter.findFirst({ select: { wordId: true } });
    if (!link) throw new Error("seed data missing: no WordCharacter rows");

    await review.recordRating(studiedUser, {
      itemType: "word",
      itemId: link.wordId,
      rating: "good",
      skillDimension: "digital_recognition",
    });

    expect(await readers.countKnownCharacters(studiedUser)).toBeGreaterThan(0);

    const links = await readers.findWordCharacters([link.wordId]);
    const knownCharacterIds = new Set(
      await readers.findKnownCharacterIds(
        studiedUser,
        links.map((row) => row.characterId),
      ),
    );
    const knownWords = deriveKnownWordIds(links, knownCharacterIds);

    expect(knownWords.has(link.wordId)).toBe(true);
  });

  it("reports no recognition rows for a cold learner, so the caller can fall back", async () => {
    await prisma.srsCardState.deleteMany({ where: { userId: coldUser } });
    await prisma.characterProgress.deleteMany({ where: { userId: coldUser } });

    expect(await readers.countKnownCharacters(coldUser)).toBe(0);
    expect(await readers.findKnownCharacterIds(coldUser, ["ch_1"])).toEqual([]);
  });
});
