#!/usr/bin/env node
/**
 * @file scripts/generate-script-map.mjs
 * @description Builds the committed simplified-to-traditional script map (Story 49-1, D1-D5).
 *
 * Inputs: the CC-CEDICT extract, the HSK word list and the chengyu dataset under `content/seed/`.
 * Output: `apps/frontend/src/shared/script/scriptMap.generated.json`, deterministic and key-sorted.
 * No database is read or written.
 *
 *   node scripts/generate-script-map.mjs            write the map
 *   node scripts/generate-script-map.mjs --stdout   print the map, write nothing
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CEDICT_FILE = "content/seed/phase1/cc-cedict-entries.json";
const HSK_FILE = "content/seed/phase1/hsk-words.json";
const CHENGYU_FILE = "content/seed/phase2/chengyu.json";
const OUTPUT_FILE = "apps/frontend/src/shared/script/scriptMap.generated.json";

/** D2: the top traditional form must hold at least this share of a character's occurrences. */
const MIN_SHARE = 0.95;

/** D5: simplified radical (component) forms only. The 气 radical is deliberately absent. */
const RADICALS = [
  "讠訁",
  "钅釒",
  "纟糹",
  "饣飠",
  "丬爿",
  "门門",
  "车車",
  "贝貝",
  "见見",
  "马馬",
  "鸟鳥",
  "鱼魚",
  "页頁",
  "风風",
  "飞飛",
  "长長",
  "齿齒",
  "龙龍",
  "龟龜",
  "韦韋",
  "麦麥",
  "黄黃",
  "齐齊",
  "卤鹵",
  "黾黽",
];

const VARIANT_ONLY_RE =
  /^(\([^)]*\) )*((old|archaic|ancient|erhua|Japanese|non-standard|obsolete) )?variant of /i;
/** U+4E00 to U+9FFF, the only range that is converted (D2). */
const inRange = (char) => char >= "\u4e00" && char <= "\u9fff";
const byCodePoint = ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (map) => Object.fromEntries([...map].sort(byCodePoint));
const readJson = (file) => JSON.parse(readFileSync(resolve(ROOT, file), "utf8"));

const increment = (counts, key, value) => {
  let row = counts.get(key);
  if (!row) counts.set(key, (row = new Map()));
  row.set(value, (row.get(value) ?? 0) + 1);
};

/** The form holding at least MIN_SHARE of the counts, else undefined. */
const dominant = (row) => {
  const total = [...row.values()].reduce((sum, n) => sum + n, 0);
  return [...row].find(([, n]) => n / total >= MIN_SHARE)?.[0];
};

function collect(entries) {
  const positional = new Map();
  const singles = new Map();
  const words = new Map();
  const simplifiedChars = new Set();
  const inMultiChar = new Set();

  for (const { simplified, traditional, definitions } of entries) {
    const simp = [...simplified];
    const trad = [...traditional];
    if (definitions.every((definition) => VARIANT_ONLY_RE.test(definition))) continue;
    for (const char of simp) simplifiedChars.add(char);

    if (!words.has(simplified)) words.set(simplified, new Set());
    words.get(simplified).add(traditional);

    if (simp.length !== trad.length) continue;
    if (simp.length === 1) {
      if (!singles.has(simplified)) singles.set(simplified, new Set());
      singles.get(simplified).add(traditional);
      continue;
    }
    simp.forEach((char, i) => {
      inMultiChar.add(char);
      increment(positional, char, trad[i]);
    });
  }
  return { positional, singles, words, simplifiedChars, inMultiChar };
}

/**
 * D2: preferred traditional form per simplified character. A form that is itself used in simplified
 * text (着 to 著) is dropped: it could not be converted back. Words containing it still convert
 * through the word exceptions, and `aliases` keeps the pair for typed input.
 */
function buildChars({ positional, singles, inMultiChar, simplifiedChars }) {
  const chars = new Map();
  for (const [char, row] of positional) {
    const form = dominant(row);
    if (inRange(char) && form && form !== char) chars.set(char, form);
  }
  for (const [char, forms] of singles) {
    if (inMultiChar.has(char) || !inRange(char) || forms.size !== 1) continue;
    const [form] = forms;
    if (form !== char) chars.set(char, form);
  }
  for (const [char, form] of chars) if (simplifiedChars.has(form)) chars.delete(char);
  return chars;
}

/**
 * Traditional-to-simplified pairs, only for characters that are never themselves simplified (D8),
 * so canonicalising simplified input can never alter it.
 */
function buildReverseChars(entries, chars, simplifiedChars) {
  const counts = new Map();
  for (const { simplified, traditional } of entries) {
    const simp = [...simplified];
    const trad = [...traditional];
    if (simp.length !== trad.length) continue;
    trad.forEach((char, i) => {
      if (char !== simp[i] && inRange(char) && !simplifiedChars.has(char)) {
        increment(counts, char, simp[i]);
      }
    });
  }
  const reverse = new Map();
  for (const [char, row] of counts) {
    const form = dominant(row);
    if (form) reverse.set(char, form);
  }
  // A preferred form must lead back to a character that converts to it. Where several do
  // (么 and 麽 to 麼), the most frequent one wins.
  const sources = new Map();
  for (const [simp, trad] of chars) sources.set(trad, [...(sources.get(trad) ?? []), simp]);
  for (const [trad, group] of sources) {
    if (group.includes(reverse.get(trad))) continue;
    const count = (simp) => counts.get(trad)?.get(simp) ?? 0;
    reverse.set(trad, group.sort().sort((a, b) => count(b) - count(a))[0]);
  }
  return reverse;
}

/** D3: HSK words and chengyu that character-by-character conversion gets wrong. */
function buildWords(chars, cedictWords) {
  const corpus = [
    ...readJson(HSK_FILE).map((word) => word.simplified),
    ...readJson(CHENGYU_FILE).idioms.map((idiom) => idiom.chengyu),
  ];
  const words = new Map();
  for (const word of corpus) {
    const forms = cedictWords.get(word);
    if (!forms || forms.size !== 1 || [...word].length < 2) continue;
    const [form] = forms;
    const byChar = [...word].map((char) => chars.get(char) ?? char).join("");
    if (byChar !== form) words.set(word, form);
  }
  return words;
}

/**
 * Input-only aliases (D8): the traditional forms CC-CEDICT pairs with a simplified character that
 * neither `chars` nor `reverseChars` can express, mostly because the form is also a simplified
 * character (著 for 着). A pair is kept only when a single-character entry also states it (a
 * `variant of` entry counts), so a pair seen only inside compounds (座標 for 坐标) is dropped.
 * Grading reads them only against a known answer; no conversion uses them. Each value lists the
 * simplified characters the key may stand for.
 */
function buildAliases(entries, reverse) {
  const singlePairs = new Set(
    entries.map(({ simplified, traditional }) => `${traditional} ${simplified}`),
  );
  const aliases = new Map();
  for (const { simplified, traditional, definitions } of entries) {
    const simp = [...simplified];
    const trad = [...traditional];
    if (simp.length !== trad.length) continue;
    if (definitions.every((definition) => VARIANT_ONLY_RE.test(definition))) continue;
    trad.forEach((char, i) => {
      if (char === simp[i] || !inRange(char) || !inRange(simp[i])) return;
      if (reverse.get(char) === simp[i] || !singlePairs.has(`${char} ${simp[i]}`)) return;
      aliases.set(char, (aliases.get(char) ?? new Set()).add(simp[i]));
    });
  }
  return new Map([...aliases].map(([char, forms]) => [char, [...forms].sort().join("")]));
}

export function buildScriptMap() {
  const entries = readJson(CEDICT_FILE);
  const collected = collect(entries);
  const chars = buildChars(collected);
  const reverse = buildReverseChars(entries, chars, collected.simplifiedChars);
  return {
    source: "Adapted from CC-CEDICT (MDBG), https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    chars: sorted(chars),
    words: sorted(buildWords(chars, collected.words)),
    reverseChars: sorted(reverse),
    aliases: sorted(buildAliases(entries, reverse)),
    radicals: sorted(new Map(RADICALS.map((pair) => [...pair]))),
  };
}

const output = `${JSON.stringify(buildScriptMap(), null, 2)}\n`;
if (process.argv.includes("--stdout")) {
  process.stdout.write(output);
} else {
  writeFileSync(resolve(ROOT, OUTPUT_FILE), output);
  console.log(`Wrote ${OUTPUT_FILE}`);
}
