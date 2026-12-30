/**
 * @file apps/backend/prisma/__tests__/demo-passages.test.ts
 * @description Content checks for the curated reading texts seeded from
 * content/seed/phase2/demo-passages.json (Epic 54 / Story 54-1).
 *
 * Fails when a sentence has no translation, or when a word of an HSK 1-2 text has no
 * entry in content/seed/phase2/words.json (the Word dictionary the seed loads).
 */
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PHASE2_DIR = path.resolve(__dirname, "../../../../content/seed/phase2/");

interface PassageFixture {
  id: string;
  title: string;
  hskLevel: number;
  content: {
    sentences: Array<{ text: string; translation?: string | null; words: string[] }>;
  };
}

/** Problems in a set of curated texts; an empty array means the content is complete. */
function contentProblems(passages: PassageFixture[], dictionary: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  for (const passage of passages) {
    passage.content.sentences.forEach((sentence, i) => {
      if (typeof sentence.translation !== "string" || sentence.translation.trim() === "") {
        problems.push(`${passage.title} sentence ${i}: no translation`);
      }
      if (passage.hskLevel <= 2) {
        for (const word of sentence.words) {
          if (!dictionary.has(word)) {
            problems.push(`${passage.title} sentence ${i}: "${word}" has no dictionary entry`);
          }
        }
      }
    });
  }
  return problems;
}

const passages = JSON.parse(
  fs.readFileSync(path.join(PHASE2_DIR, "demo-passages.json"), "utf8"),
) as PassageFixture[];
const dictionary = new Set(
  (
    JSON.parse(fs.readFileSync(path.join(PHASE2_DIR, "words.json"), "utf8")) as Array<{
      simplified: string;
    }>
  ).map((w) => w.simplified),
);

describe("curated reading texts (Epic 54 / Story 54-1)", () => {
  it("has 18 texts: the original six plus six HSK 1 and six HSK 2 appended", () => {
    expect(passages).toHaveLength(18);
    expect(passages.filter((p) => p.hskLevel === 1)).toHaveLength(7);
    expect(passages.filter((p) => p.hskLevel === 2)).toHaveLength(7);
  });

  it("gives each sentence of every text a translation", () => {
    expect(contentProblems(passages, dictionary).filter((p) => p.includes("translation"))).toEqual(
      [],
    );
  });

  it("finds a dictionary entry for every word of every HSK 1-2 text", () => {
    expect(
      contentProblems(passages, dictionary).filter((p) => p.includes("dictionary entry")),
    ).toEqual([]);
  });

  describe("the check itself fails on bad content", () => {
    const text = (sentences: PassageFixture["content"]["sentences"]): PassageFixture => ({
      id: "p_test",
      title: "test",
      hskLevel: 1,
      content: { sentences },
    });

    it("reports a sentence with no translation", () => {
      const problems = contentProblems([text([{ text: "我。", words: ["我"] }])], new Set(["我"]));
      expect(problems).toEqual(["test sentence 0: no translation"]);
    });

    it("reports a blank translation", () => {
      const problems = contentProblems(
        [text([{ text: "我。", translation: "  ", words: ["我"] }])],
        new Set(["我"]),
      );
      expect(problems).toEqual(["test sentence 0: no translation"]);
    });

    it("reports an HSK 1-2 word with no dictionary entry", () => {
      const problems = contentProblems(
        [text([{ text: "我每天。", translation: "I every day.", words: ["我", "每天"] }])],
        new Set(["我"]),
      );
      expect(problems).toEqual(['test sentence 0: "每天" has no dictionary entry']);
    });

    it("does not require a dictionary entry for words in an HSK 3+ text", () => {
      const higher = {
        ...text([{ text: "游泳。", translation: "Swim.", words: ["游泳"] }]),
        hskLevel: 3,
      };
      expect(contentProblems([higher], new Set())).toEqual([]);
    });
  });
});
