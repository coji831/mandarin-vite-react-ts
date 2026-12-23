/**
 * @file apps/frontend/src/shared/script/convert.ts
 * @description Pure render-time conversion between simplified and traditional Chinese (Story 49-1).
 *
 * The map is passed in rather than imported, so callers can load the generated
 * `scriptMap.generated.json` lazily. Convert painted text only: never ids, keys, URLs, API bodies,
 * audio input or anything that is graded or stored.
 */

/** The conversion tables of `scriptMap.generated.json`. */
export interface ScriptMap {
  /** Simplified character to its preferred traditional form. */
  readonly chars: Readonly<Record<string, string>>;
  /** Simplified words that character-by-character conversion gets wrong. */
  readonly words: Readonly<Record<string, string>>;
  /** Traditional character to simplified; no key is itself a simplified character. */
  readonly reverseChars: Readonly<Record<string, string>>;
  /** Input only: a traditional character to the other simplified characters it may stand for. */
  readonly aliases: Readonly<Record<string, string>>;
  /** Simplified radical (component) forms to traditional ones. */
  readonly radicals: Readonly<Record<string, string>>;
}

interface WordTable {
  readonly entries: ReadonlyMap<string, string>;
  /** Length in code points of the longest word. */
  readonly longest: number;
}

interface WordTables {
  readonly forward: WordTable;
  readonly reverse: WordTable;
}

const tablesByMap = new WeakMap<ScriptMap, WordTables>();

const toTable = (pairs: [string, string][]): WordTable => ({
  entries: new Map(pairs),
  longest: pairs.reduce((max, [word]) => Math.max(max, [...word].length), 0),
});

function wordTables(map: ScriptMap): WordTables {
  let tables = tablesByMap.get(map);
  if (!tables) {
    const pairs = Object.entries(map.words);
    tables = {
      forward: toTable(pairs),
      reverse: toTable(pairs.map(([from, to]): [string, string] => [to, from])),
    };
    tablesByMap.set(map, tables);
  }
  return tables;
}

const has = (table: Readonly<Record<string, string>>, char: string): boolean =>
  Object.prototype.hasOwnProperty.call(table, char);

const lookup = (table: Readonly<Record<string, string>>, char: string): string =>
  has(table, char) ? table[char] : char;

/** Longest word exception first at each position, else the single character. */
function convert(text: string, words: WordTable, chars: Readonly<Record<string, string>>): string {
  const source = [...text];
  let output = "";
  let index = 0;
  while (index < source.length) {
    let word: string | undefined;
    let length = Math.min(words.longest, source.length - index);
    for (; length > 1; length -= 1) {
      word = words.entries.get(source.slice(index, index + length).join(""));
      if (word !== undefined) break;
    }
    if (word === undefined) {
      output += lookup(chars, source[index]);
      index += 1;
    } else {
      output += word;
      index += length;
    }
  }
  return output;
}

/** Simplified text as displayed in traditional characters. Unmapped text passes through. */
export function toTraditional(text: string, map: ScriptMap): string {
  return convert(text, wordTables(map).forward, map.chars);
}

/** A radical or component glyph in its traditional form; characters off the radical list stay. */
export function toRadical(text: string, map: ScriptMap): string {
  return [...text].map((char) => lookup(map.radicals, char)).join("");
}

/** Traditional input back to the simplified form that content is stored and graded in. */
export function toCanonical(text: string, map: ScriptMap): string {
  return convert(text, wordTables(map).reverse, map.reverseChars);
}

/** The server's typed-answer normalisation: NFKC, trimmed, single spaces. */
const normalise = (text: string): string => text.normalize("NFKC").trim().replace(/\s+/g, " ");

/** Whether `typed` is `expected`, or a traditional way of writing that simplified character. */
const writes = (typed: string, expected: string, map: ScriptMap): boolean =>
  typed === expected ||
  lookup(map.reverseChars, typed) === expected ||
  (has(map.aliases, typed) && map.aliases[typed].includes(expected));

/**
 * What to submit for text typed in traditional mode. When every character of `typed` writes the
 * matching character of an expected answer, that answer is returned; otherwise the plain
 * `toCanonical` text. Matching runs from typed to expected only, so typing 着 never answers 著.
 */
export function toAnswer(typed: string, expected: readonly string[], map: ScriptMap): string {
  const source = [...normalise(typed)];
  const match = expected.find((answer) => {
    const target = [...normalise(answer)];
    return (
      target.length === source.length && source.every((char, i) => writes(char, target[i], map))
    );
  });
  return match ?? toCanonical(typed, map);
}
