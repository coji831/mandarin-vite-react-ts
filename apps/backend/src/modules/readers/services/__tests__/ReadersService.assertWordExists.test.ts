/**
 * @file apps/backend/src/modules/readers/services/__tests__/ReadersService.assertWordExists.test.ts
 * @description Unit tests for `ReadersService.assertWordExists` (Epic 40 / Story 40-4 fix).
 * The reveal route calls it before logging, so an unknown word id must throw
 * `WordNotFoundError` and must not reach any write.
 */
import { describe, it, expect, vi } from "vitest";
import { ReadersService } from "../ReadersService.js";
import { WordNotFoundError } from "../../types/readers-errors.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

function buildService(findWordById: ReturnType<typeof vi.fn>): ReadersService {
  const repository = { findWordById } as any;
  return new ReadersService(
    repository,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    { isPivotReached: async () => false },
    {} as any,
  );
}

describe("ReadersService.assertWordExists (Epic 40 / Story 40-4 fix)", () => {
  it("resolves when the word id exists", async () => {
    const findWordById = vi.fn().mockResolvedValue({ id: "w_00001" });
    const service = buildService(findWordById);

    await expect(service.assertWordExists("w_00001")).resolves.toBeUndefined();
    expect(findWordById).toHaveBeenCalledWith("w_00001");
  });

  it("throws WordNotFoundError for an unknown word id", async () => {
    const findWordById = vi.fn().mockResolvedValue(null);
    const service = buildService(findWordById);

    await expect(service.assertWordExists("w_99999")).rejects.toBeInstanceOf(WordNotFoundError);
  });
});
