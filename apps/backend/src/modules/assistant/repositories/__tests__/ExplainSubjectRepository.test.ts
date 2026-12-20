/**
 * @file apps/backend/src/modules/assistant/repositories/__tests__/ExplainSubjectRepository.test.ts
 * @description Subject text joining, reference explanations and the unsupported-kind branch for
 *   the explain subject source (Epic 42 / Story 42-5). Prisma is mocked; no database is touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const word = vi.hoisted(() => ({ findUnique: vi.fn() }));
const grammarPattern = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { word, grammarPattern },
}));

import { ExplainSubjectRepository } from "../ExplainSubjectRepository.js";

describe("ExplainSubjectRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("joins a word's surface, pinyin and meaning, with no reference explanation", async () => {
    word.findUnique.mockResolvedValue({ simplified: "好", pinyin: "hǎo", meaning: "good" });

    const subject = await new ExplainSubjectRepository().findSubject("w_00001", "word");

    expect(word.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "w_00001" } }),
    );
    expect(subject).toEqual({ subjectText: "好 | hǎo | good", referenceExplanation: null });
  });

  it("drops empty and null word fields from the subject text", async () => {
    word.findUnique.mockResolvedValue({ simplified: "好", pinyin: null, meaning: "" });

    const subject = await new ExplainSubjectRepository().findSubject("w_00001", "word");

    expect(subject?.subjectText).toBe("好");
  });

  it("returns null when the word does not exist", async () => {
    word.findUnique.mockResolvedValue(null);

    await expect(
      new ExplainSubjectRepository().findSubject("w_missing", "word"),
    ).resolves.toBeNull();
  });

  it("joins a grammar pattern's name and structure and carries its explanation as the reference", async () => {
    grammarPattern.findUnique.mockResolvedValue({
      name: "把 (bǎ) disposal construction",
      structure: "Subj + 把 + Obj + Verb",
      explanation: "Moves an object before the verb.",
    });

    const subject = await new ExplainSubjectRepository().findSubject("gr_0001", "grammar");

    expect(grammarPattern.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { content_id: "gr_0001" } }),
    );
    expect(subject).toEqual({
      subjectText: "把 (bǎ) disposal construction | Subj + 把 + Obj + Verb",
      referenceExplanation: "Moves an object before the verb.",
    });
  });

  it("returns null when the grammar pattern does not exist", async () => {
    grammarPattern.findUnique.mockResolvedValue(null);

    await expect(
      new ExplainSubjectRepository().findSubject("gr_missing", "grammar"),
    ).resolves.toBeNull();
  });

  it("returns null for an unsupported kind without touching the database", async () => {
    await expect(new ExplainSubjectRepository().findSubject("x", "sentence")).resolves.toBeNull();

    expect(word.findUnique).not.toHaveBeenCalled();
    expect(grammarPattern.findUnique).not.toHaveBeenCalled();
  });

  it("wraps a database failure with a Failed to message", async () => {
    word.findUnique.mockRejectedValue(new Error("db down"));

    await expect(new ExplainSubjectRepository().findSubject("w_00001", "word")).rejects.toThrow(
      "Failed to find explain subject",
    );
  });
});
