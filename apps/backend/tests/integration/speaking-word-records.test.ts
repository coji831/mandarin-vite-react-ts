/**
 * @file apps/backend/tests/integration/speaking-word-records.test.ts
 * @description DB-backed proof for Epic 56 / Story 56-2: "heard" then "said" for one prompt leaves one
 *   `SpeakingWordRecord` per word with both times, a repeat changes nothing, and unknown word ids are not
 *   found. Writes to the test database only; `afterAll` removes the synthetic user, cascading the rows.
 *   No `describe.skipIf`: an unreachable test database fails this file.
 */
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { SPEAKING_PHRASE_PROMPTS } from "@mandarin/shared-constants";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { SpeakingGuardrailRepository } from "../../src/modules/speaking-guardrail/repositories/SpeakingGuardrailRepository.js";
import { SpeakingGuardrailService } from "../../src/modules/speaking-guardrail/services/SpeakingGuardrailService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
if (!db.available) {
  throw new Error("Failed to reach the integration test database for the Story 56-2 suite");
}

const userId = crypto.randomUUID();
const prompt = SPEAKING_PHRASE_PROMPTS.find((candidate) => candidate.id === "ask-name")!;
const repository = new SpeakingGuardrailRepository();

let clock = new Date("2027-01-01T10:00:00.000Z");
const service = new SpeakingGuardrailService(repository, {} as never, () => clock);

function rows() {
  return prisma.speakingWordRecord.findMany({ where: { userId }, orderBy: { wordId: "asc" } });
}

describe("speaking word records against the test database (Story 56-2)", () => {
  beforeAll(async () => {
    await prisma.user.create({
      data: { id: userId, email: `speaking-words-${userId}@example.test`, passwordHash: "x" },
    });
  });

  afterAll(async () => {
    try {
      await prisma.user.deleteMany({ where: { id: userId } });
    } finally {
      await disconnectDatabase();
    }
  });

  it("keeps one row per word with the first heard and said times", async () => {
    const heardAt = clock;
    const heard = await service.markWords(userId, { prompt, action: "heard" });
    expect(heard.wordIds).toEqual([...prompt.wordIds]);

    clock = new Date("2027-01-01T10:05:00.000Z");
    const saidAt = clock;
    await service.markWords(userId, { prompt, action: "said" });

    const first = await rows();
    expect(first.map((row) => row.wordId)).toEqual([...prompt.wordIds].sort());
    for (const row of first) {
      expect(row.heardAt).toEqual(heardAt);
      expect(row.saidAt).toEqual(saidAt);
    }

    clock = new Date("2027-01-02T09:00:00.000Z");
    await service.markWords(userId, { prompt, action: "heard" });
    await service.markWords(userId, { prompt, action: "said" });
    expect(await rows()).toEqual(first);
  });

  it("does not find a word id that is not in the database", async () => {
    const [known] = prompt.wordIds;
    expect(await repository.findExistingWordIds([known, "w_missing"])).toEqual([known]);
  });
});
