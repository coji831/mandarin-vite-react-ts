// @vitest-environment node
/**
 * @file apps/frontend/src/shared/script/__tests__/convert.test.ts
 * @description The converter against the committed script map and the real corpora (Story 49-1).
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { toAnswer, toCanonical, toRadical, toTraditional } from "../convert";
import scriptMap from "../scriptMap.generated.json";

const ROOT = resolve(__dirname, "../../../../../..");
const readText = (file: string) => readFileSync(resolve(ROOT, file), "utf8");
const readJson = <T>(file: string): T => JSON.parse(readText(file)) as T;

const hskWords = readJson<{ simplified: string }[]>("content/seed/phase1/hsk-words.json").map(
  (word) => word.simplified,
);
const chengyu = readJson<{ idioms: { chengyu: string }[] }>(
  "content/seed/phase2/chengyu.json",
).idioms.map((idiom) => idiom.chengyu);
const glyphs = readJson<{ characters: { glyph: string }[] }>(
  "content/characters/characters.json",
).characters.map((character) => character.glyph);
const corpus = [...hskWords, ...chengyu, ...glyphs];

const traditional = (text: string) => toTraditional(text, scriptMap);

describe("toTraditional", () => {
  it.each([
    ["爱", "愛"],
    ["欢", "歡"],
    ["发现", "發現"],
    ["头发", "頭髮"],
    ["干净", "乾淨"],
    ["气", "氣"],
  ])("converts %s to %s", (input, expected) => {
    expect(traditional(input)).toBe(expected);
  });

  it("leaves a standalone ambiguous character simplified", () => {
    expect(traditional("发")).toBe("发");
    expect(traditional("着")).toBe("着");
  });

  it("converts an ambiguous character inside a known word", () => {
    expect(traditional("接着")).toBe("接著");
  });

  it("applies word exceptions inside running text", () => {
    expect(traditional("我发现他的头发很干净。")).toBe("我發現他的頭髮很乾淨。");
  });

  it("passes non-Han and empty text through", () => {
    expect(traditional("")).toBe("");
    expect(traditional("nǐ hǎo, HSK 1! 𨓹")).toBe("nǐ hǎo, HSK 1! 𨓹");
  });

  it("is idempotent over the corpus", () => {
    const changed = corpus.filter((word) => traditional(traditional(word)) !== traditional(word));
    expect(changed).toEqual([]);
  });
});

describe("toRadical", () => {
  it("converts component forms only", () => {
    expect(toRadical("讠钅纟饣门", scriptMap)).toBe("訁釒糹飠門");
  });

  it("keeps the 气 radical while the word character converts", () => {
    expect(toRadical("气", scriptMap)).toBe("气");
    expect(traditional("气")).toBe("氣");
  });
});

describe("toCanonical", () => {
  it("round-trips every HSK word, chengyu and corpus glyph", () => {
    const failures = corpus.filter((word) => toCanonical(traditional(word), scriptMap) !== word);
    expect(failures).toEqual([]);
  });

  it("never alters simplified corpus text", () => {
    expect(corpus.filter((word) => toCanonical(word, scriptMap) !== word)).toEqual([]);
  });

  it("accepts traditional forms the display conversion does not produce", () => {
    expect(toCanonical("髮發", scriptMap)).toBe("发发");
  });
});

describe("toAnswer", () => {
  const answer = (typed: string, expected: string) => toAnswer(typed, [expected], scriptMap);

  it.each([
    ["著", "着"],
    ["於", "于"],
    ["乾", "干"],
    ["瞭", "了"],
    ["徵", "征"],
    ["摺", "折"],
    ["薰", "熏"],
    ["妳", "你"],
    ["看著", "看着"],
    ["著急", "着急"],
  ])("accepts typed %s for %s", (typed, expected) => {
    expect(answer(typed, expected)).toBe(expected);
  });

  it.each([
    ["着", "著"],
    ["座", "坐"],
    ["干", "乾"],
    ["奶", "你"],
    ["妳", "奶"],
    ["看著", "看了"],
    ["著", "看着"],
  ])("leaves typed %s wrong for %s", (typed, expected) => {
    expect(answer(typed, expected)).not.toBe(expected);
  });

  it("accepts the displayed form of every corpus word", () => {
    const failures = corpus.filter((word) => answer(traditional(word), word) !== word);
    expect(failures).toEqual([]);
  });

  it("changes neither display conversion nor toCanonical", () => {
    expect(traditional("着")).toBe("着");
    expect(toCanonical("著", scriptMap)).toBe("著");
  });
});

describe("generated map", () => {
  it("carries its source and licence", () => {
    expect(scriptMap.source).toContain("CC-CEDICT");
    expect(scriptMap.license).toBe("CC BY-SA 4.0");
  });

  it("only converts to glyphs that have stroke data", () => {
    const stroked = new Set(
      readJson<{ character: string }[]>("content/seed/phase1/mmah-entries.json").map(
        (entry) => entry.character,
      ),
    );
    const missing = glyphs.filter((glyph) => {
      const converted = traditional(glyph);
      return converted !== glyph && [...converted].some((char) => !stroked.has(char));
    });
    expect(missing).toEqual([]);
  });

  it("is generated deterministically and is up to date", () => {
    const generate = () =>
      execFileSync(
        process.execPath,
        [resolve(ROOT, "scripts/generate-script-map.mjs"), "--stdout"],
        { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
      );
    const first = generate();
    expect(generate()).toBe(first);
    expect(readText("apps/frontend/src/shared/script/scriptMap.generated.json")).toBe(first);
  }, 60_000);
});
