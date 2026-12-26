import { describe, expect, it } from "vitest";
import { computeRepresentativeRanks } from "../enrich/build-pinyin-representatives.js";
import { pickReading, toNumbered } from "../enrich/pick-reading.js";

const entry = (pinyinNumbered: string, ...definitions: string[]) => ({
  pinyinRaw: pinyinNumbered,
  pinyinNumbered,
  definitions,
});

describe("pickReading", () => {
  const look = [entry("kan1", "to look after"), entry("kan4", "to see")];

  it("takes the character's usual reading over file order", () => {
    expect(pickReading(look, "kàn")?.pinyinNumbered).toBe("kan4");
  });

  it("passes over a surname or variant sense", () => {
    const entries = [entry("Zha1", "surname Zha"), entry("cha2", "to check")];
    expect(pickReading(entries)?.pinyinNumbered).toBe("cha2");
  });

  it("lets a curated reading win and fails on a stale one", () => {
    expect(pickReading(look, "kàn", { simplified: "看", pinyin: "kan1" })?.pinyinNumbered).toBe(
      "kan1",
    );
    expect(() => pickReading(look, "kàn", { simplified: "看", pinyin: "kan3" })).toThrow(/kan3/);
  });

  it("writes ü and the neutral tone the CC-CEDICT way", () => {
    expect(toNumbered("lǜ")).toBe("lu:4");
    expect(toNumbered("le")).toBe("le5");
  });
});

describe("computeRepresentativeRanks — usual reading", () => {
  const row = (characterId: string) => ({
    pinyinSyllableId: "ps_00001",
    characterId,
    readingType: "primary" as const,
    isDefault: true,
  });
  const character = (id: string, usual: string | null, hskLevel: number | null) => ({
    id,
    glyph: id,
    hskLevel,
    frequencyRank: null,
    readings: usual ? [{ pinyin: usual, type: "primary" }] : [],
  });

  it("ranks matching, then unknown, then differently-read characters", () => {
    const { mappings } = computeRepresentativeRanks({
      mappings: [row("other"), row("unknown"), row("match")],
      characters: [
        character("other", "bù", 1),
        character("unknown", null, null),
        // The vowel carrying the mark differs; the tone does not.
        character("match", "líu", 7),
      ],
      syllables: [{ syllablePretty: "liú" }],
      curated: [],
    });

    const order = [...mappings].sort((a, b) => a.representativeRank - b.representativeRank);
    expect(order.map((m) => m.characterId)).toEqual(["match", "unknown", "other"]);
  });
});
