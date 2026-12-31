// @vitest-environment node
/**
 * @file services/__tests__/characterDecompositionService.test.ts
 * @description Tests for fetchCharacterDecomposition (Epic 54 / Story 54-4): the parts are
 * returned with the radical flag, a 404 means no character row (null, not an error), and any
 * other failure rethrows.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fetchCharacterDecomposition } from "../characterDecompositionService";

const mockGet = vi.fn();

vi.mock("shared/api", () => ({
  apiClient: {
    get: (...args: unknown[]) => mockGet(...args),
  },
}));

describe("fetchCharacterDecomposition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests the decomposition of the glyph and returns the parts with isRadical", async () => {
    const body = {
      glyph: "喜",
      components: [{ glyph: "口", type: "semantic", meaning: "mouth", isRadical: true }],
    };
    mockGet.mockResolvedValue({ data: body });

    const result = await fetchCharacterDecomposition("喜");

    expect(mockGet).toHaveBeenCalledWith("/v1/characters/喜/decomposition", { timeout: 10000 });
    expect(result).toEqual(body);
  });

  it("unwraps a data envelope", async () => {
    const body = { glyph: "喜", components: [] };
    mockGet.mockResolvedValue({ data: { data: body } });

    expect(await fetchCharacterDecomposition("喜")).toEqual(body);
  });

  it("resolves to null when the character has no row (404)", async () => {
    mockGet.mockRejectedValue({ status: 404 });

    expect(await fetchCharacterDecomposition("欢")).toBeNull();
  });

  it("rethrows any other failure", async () => {
    const failure = { response: { status: 500 } };
    mockGet.mockRejectedValue(failure);

    await expect(fetchCharacterDecomposition("喜")).rejects.toBe(failure);
  });
});
