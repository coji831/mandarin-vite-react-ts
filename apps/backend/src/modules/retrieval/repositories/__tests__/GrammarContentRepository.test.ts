/**
 * @file apps/backend/src/modules/retrieval/repositories/__tests__/GrammarContentRepository.test.ts
 * @description Prisma mapping, id ordering and error wrapping for the retrieval grammar source
 *   (Epic 42, grammar kind). Prisma is mocked; no database is touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const grammarPattern = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { grammarPattern },
}));

import { GrammarContentRepository } from "../GrammarContentRepository.js";

const ROW = {
  content_id: "gr_0001",
  name: "把 (bǎ) disposal construction",
  structure: "Subj + 把 + Obj + Verb + Complement",
  phase: 2,
};

describe("GrammarContentRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps a pattern row by its content_id to a candidate", async () => {
    grammarPattern.findUnique.mockResolvedValue(ROW);

    const candidate = await new GrammarContentRepository().findPatternById("gr_0001");

    expect(grammarPattern.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { content_id: "gr_0001" } }),
    );
    expect(candidate).toEqual({
      contentId: "gr_0001",
      name: "把 (bǎ) disposal construction",
      structure: "Subj + 把 + Obj + Verb + Complement",
      phase: 2,
    });
  });

  it("returns null when no pattern has the content_id", async () => {
    grammarPattern.findUnique.mockResolvedValue(null);

    await expect(new GrammarContentRepository().findPatternById("gr_9999")).resolves.toBeNull();
  });

  it("lists every pattern in content_id order", async () => {
    grammarPattern.findMany.mockResolvedValue([ROW]);

    const candidates = await new GrammarContentRepository().findAllPatterns();

    expect(grammarPattern.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { content_id: "asc" } }),
    );
    expect(candidates).toEqual([
      {
        contentId: "gr_0001",
        name: "把 (bǎ) disposal construction",
        structure: "Subj + 把 + Obj + Verb + Complement",
        phase: 2,
      },
    ]);
  });

  it("wraps a lookup failure with a Failed to message", async () => {
    grammarPattern.findUnique.mockRejectedValue(new Error("db down"));

    await expect(new GrammarContentRepository().findPatternById("gr_0001")).rejects.toThrow(
      "Failed to find grammar pattern by id",
    );
  });

  it("wraps a list failure with a Failed to message", async () => {
    grammarPattern.findMany.mockRejectedValue(new Error("db down"));

    await expect(new GrammarContentRepository().findAllPatterns()).rejects.toThrow(
      "Failed to find all grammar patterns",
    );
  });
});
