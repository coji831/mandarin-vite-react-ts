/**
 * @file apps/backend/src/modules/readers/services/__tests__/knownWords.test.ts
 * @description Epic 27 / Story 27-8 — the known-word rule, and the switch from
 * the derived-level fallback to the recognition projection.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { deriveKnownWordIds } from "../knownWords.js";
import { ReadersService } from "../ReadersService.js";

describe("deriveKnownWordIds (Story 27-8)", () => {
  const links = [
    { wordId: "w_1", characterId: "ch_1" },
    { wordId: "w_1", characterId: "ch_2" },
    { wordId: "w_2", characterId: "ch_1" },
    { wordId: "w_3", characterId: "ch_1" },
    { wordId: "w_3", characterId: "ch_3" },
  ];

  it("marks a word known only when every character has recognition", () => {
    const known = deriveKnownWordIds(links, new Set(["ch_1", "ch_2"]));

    expect([...known].sort()).toEqual(["w_1", "w_2"]);
  });

  it("never marks a word with no characters", () => {
    expect(deriveKnownWordIds([], new Set(["ch_1"])).size).toBe(0);
  });

  it("keeps a partially-known word unknown", () => {
    const known = deriveKnownWordIds(links, new Set(["ch_1"]));

    expect([...known]).toEqual(["w_2"]);
  });
});

describe("ReadersService.computeKnownWordIds (Story 27-8)", () => {
  const segments = [
    { wordId: "w_1", text: "\u7231" },
    { wordId: "w_2", text: "\u597d" },
  ] as never[];

  let repository: Record<string, ReturnType<typeof vi.fn>>;
  let segmenter: Record<string, ReturnType<typeof vi.fn>>;
  let service: ReadersService;
  let computeKnownWordIds: (userId: string, segments: never[]) => Promise<Set<string>>;

  beforeEach(() => {
    repository = {
      countKnownCharacters: vi.fn(),
      findWordCharacters: vi.fn(),
      findKnownCharacterIds: vi.fn(),
      getUserCharacterCoverage: vi.fn(),
    };
    segmenter = { getWordHskLevel: vi.fn() };

    service = new ReadersService(
      repository as never,
      {} as never,
      segmenter as never,
      {} as never,
      {} as never,
      {} as never,
      { getTrack: vi.fn() } as never,
      { isPivotReached: vi.fn() } as never,
      {} as never,
    );

    computeKnownWordIds = (
      service as unknown as {
        computeKnownWordIds: (userId: string, segments: never[]) => Promise<Set<string>>;
      }
    ).computeKnownWordIds.bind(service);
  });

  it("uses the recognition projection when the learner has any", async () => {
    repository.countKnownCharacters.mockResolvedValue(3);
    repository.findWordCharacters.mockResolvedValue([
      { wordId: "w_1", characterId: "ch_1" },
      { wordId: "w_2", characterId: "ch_2" },
    ]);
    repository.findKnownCharacterIds.mockResolvedValue(["ch_1"]);

    const known = await computeKnownWordIds("user123", segments);

    expect([...known]).toEqual(["w_1"]);
    expect(segmenter.getWordHskLevel).not.toHaveBeenCalled();
  });

  it("falls back to the derived level for a learner with no recognition rows", async () => {
    repository.countKnownCharacters.mockResolvedValue(0);
    repository.getUserCharacterCoverage.mockResolvedValue([
      { hskLevel: 1, coverageRatio: 0.9 },
      { hskLevel: 2, coverageRatio: 0.4 },
    ]);
    segmenter.getWordHskLevel.mockImplementation((wordId: string) => (wordId === "w_1" ? 1 : 3));

    const known = await computeKnownWordIds("user123", segments);

    expect([...known]).toEqual(["w_1"]);
    expect(repository.findWordCharacters).not.toHaveBeenCalled();
  });

  it("returns an empty set when no segment carries a word id", async () => {
    const known = await computeKnownWordIds("user123", [{ text: "\uff01" }] as never[]);

    expect(known.size).toBe(0);
    expect(repository.countKnownCharacters).not.toHaveBeenCalled();
  });
});
