/**
 * @file apps/backend/src/modules/assistant/repositories/__tests__/ExplainCacheRepository.test.ts
 * @description Prisma mapping, the compound unique key, the skip-duplicate insert and error
 *   wrapping for the explain cache store (Epic 42 / Story 42-5). Prisma is mocked; no database is
 *   touched.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const explainCache = vi.hoisted(() => ({
  findUnique: vi.fn(),
  createMany: vi.fn(),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: { explainCache },
}));

import { ExplainCacheRepository } from "../ExplainCacheRepository.js";

const KEY = { contentId: "w_00001", kind: "word", level: 1 };

const DB_ROW = {
  id: "row-1",
  contentId: "w_00001",
  kind: "word",
  level: 1,
  body: "A common word meaning good.",
  source: "generated",
  truncated: false,
};

describe("ExplainCacheRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("findByKey", () => {
    it("reads by the compound unique key and maps the row", async () => {
      explainCache.findUnique.mockResolvedValue(DB_ROW);

      const row = await new ExplainCacheRepository().findByKey(KEY);

      expect(explainCache.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { contentId_kind_level: { contentId: "w_00001", kind: "word", level: 1 } },
        }),
      );
      expect(row).toEqual({
        id: "row-1",
        contentId: "w_00001",
        kind: "word",
        level: 1,
        body: "A common word meaning good.",
        source: "generated",
        truncated: false,
      });
    });

    it("returns null when no row holds the key", async () => {
      explainCache.findUnique.mockResolvedValue(null);

      await expect(new ExplainCacheRepository().findByKey(KEY)).resolves.toBeNull();
    });

    it("maps a curated row to source curated", async () => {
      explainCache.findUnique.mockResolvedValue({ ...DB_ROW, source: "curated" });

      const row = await new ExplainCacheRepository().findByKey(KEY);

      expect(row?.source).toBe("curated");
    });

    it("rejects a row whose source is not a known value", async () => {
      explainCache.findUnique.mockResolvedValue({ ...DB_ROW, source: "imported" });

      await expect(new ExplainCacheRepository().findByKey(KEY)).rejects.toThrow(
        "Failed to find explain cache row",
      );
    });

    it("wraps a database failure with a Failed to message", async () => {
      explainCache.findUnique.mockRejectedValue(new Error("db down"));

      await expect(new ExplainCacheRepository().findByKey(KEY)).rejects.toThrow(
        "Failed to find explain cache row",
      );
    });
  });

  describe("insertGenerated", () => {
    it("inserts a generated row with skip-duplicates and returns the stored row", async () => {
      explainCache.createMany.mockResolvedValue({ count: 1 });
      explainCache.findUnique.mockResolvedValue(DB_ROW);

      const stored = await new ExplainCacheRepository().insertGenerated({
        ...KEY,
        body: "A common word meaning good.",
        truncated: false,
      });

      expect(explainCache.createMany).toHaveBeenCalledWith({
        data: [
          {
            contentId: "w_00001",
            kind: "word",
            level: 1,
            body: "A common word meaning good.",
            source: "generated",
            truncated: false,
          },
        ],
        skipDuplicates: true,
      });
      expect(stored.id).toBe("row-1");
    });

    it("returns the pre-existing row when a concurrent writer won the key", async () => {
      explainCache.createMany.mockResolvedValue({ count: 0 });
      explainCache.findUnique.mockResolvedValue({ ...DB_ROW, source: "curated", id: "row-cur" });

      const stored = await new ExplainCacheRepository().insertGenerated({
        ...KEY,
        body: "Ignored body.",
        truncated: true,
      });

      expect(stored).toMatchObject({ id: "row-cur", source: "curated" });
    });

    it("fails when the row is missing after the insert", async () => {
      explainCache.createMany.mockResolvedValue({ count: 0 });
      explainCache.findUnique.mockResolvedValue(null);

      await expect(
        new ExplainCacheRepository().insertGenerated({ ...KEY, body: "x", truncated: false }),
      ).rejects.toThrow("Failed to insert generated explain cache row");
    });

    it("wraps a database failure with a Failed to message", async () => {
      explainCache.createMany.mockRejectedValue(new Error("db down"));

      await expect(
        new ExplainCacheRepository().insertGenerated({ ...KEY, body: "x", truncated: false }),
      ).rejects.toThrow("Failed to insert generated explain cache row");
    });
  });
});
