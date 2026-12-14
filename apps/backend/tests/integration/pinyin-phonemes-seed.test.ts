/**
 * @file apps/backend/tests/integration/pinyin-phonemes-seed.test.ts
 * @description Data guard for Epic 28 / Story 28.8. Reads files only — no DB.
 *
 * Pins the PinyinPhoneme layer at 21 initials + 38 finals = 59 rows, the nine
 * rows added by Story 28.8 and the AC field set on each of them. `io` never
 * existed and must stay absent.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(__dirname, "../../../../content/seed/phase2");

interface PinyinPhonemeRow {
  id: string;
  pinyin: string;
  ipa?: string | null;
  description?: string | null;
  mouthPosition?: string | null;
  category?: string;
  voiced?: boolean | null;
  aspirated?: boolean | null;
  type?: string;
  toneVariants?: Record<string, string>;
  pronunciationGuide?: string;
  commonIssues?: string;
  phonemeType: string;
}

const phonemes: PinyinPhonemeRow[] = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "pinyin-phonemes.json"), "utf-8"),
);

const ADDED_PINYIN: Record<"initial" | "final", string[]> = {
  initial: ["c", "s", "z"],
  final: ["er", "üan", "ün", "ueng", "ê", "-i"],
};

const AC_FIELDS = [
  "id",
  "pinyin",
  "ipa",
  "description",
  "mouthPosition",
  "category",
  "voiced",
  "aspirated",
  "type",
  "pronunciationGuide",
  "commonIssues",
  "phonemeType",
];

const TONE_KEYS = ["tone1", "tone2", "tone3", "tone4", "tone0"];

function nonEmpty(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

describe("pinyin phonemes seed (Story 28.8)", () => {
  it("holds 59 phonemes: 21 initials and 38 finals", () => {
    const initials = phonemes.filter((row) => row.phonemeType === "initial");
    const finals = phonemes.filter((row) => row.phonemeType === "final");

    expect(phonemes).toHaveLength(59);
    expect(initials).toHaveLength(21);
    expect(finals).toHaveLength(38);
    expect(initials.length + finals.length).toBe(phonemes.length);
  });

  it("never includes an io phoneme", () => {
    expect(phonemes.some((row) => row.pinyin === "io")).toBe(false);
  });

  it("contains the nine added pinyin values", () => {
    const added = phonemes.filter((row) =>
      [...ADDED_PINYIN.initial, ...ADDED_PINYIN.final].includes(row.pinyin),
    );

    expect(added).toHaveLength(9);
    for (const pinyin of ADDED_PINYIN.initial) {
      expect(phonemes.some((row) => row.phonemeType === "initial" && row.pinyin === pinyin)).toBe(
        true,
      );
    }
    for (const pinyin of ADDED_PINYIN.final) {
      expect(phonemes.some((row) => row.phonemeType === "final" && row.pinyin === pinyin)).toBe(
        true,
      );
    }
  });

  it("keeps every id unique", () => {
    expect(new Set(phonemes.map((row) => row.id)).size).toBe(phonemes.length);
  });

  it("gives each of the nine added rows the full AC field set with no empty required value", () => {
    const added = phonemes.filter((row) =>
      [...ADDED_PINYIN.initial, ...ADDED_PINYIN.final].includes(row.pinyin),
    );

    for (const row of added) {
      for (const field of AC_FIELDS) {
        expect(row, `${row.id} is missing ${field}`).toHaveProperty(field);
      }
      expect(nonEmpty(row.id)).toBe(true);
      expect(nonEmpty(row.pinyin)).toBe(true);
      expect(nonEmpty(row.ipa)).toBe(true);
      expect(nonEmpty(row.description)).toBe(true);
      expect(nonEmpty(row.type)).toBe(true);
      expect(nonEmpty(row.category)).toBe(true);
      expect(nonEmpty(row.phonemeType)).toBe(true);
      expect(nonEmpty(row.pronunciationGuide)).toBe(true);
      expect(typeof row.commonIssues).toBe("string");

      if (row.phonemeType === "initial") {
        expect(nonEmpty(row.mouthPosition)).toBe(true);
        expect(typeof row.voiced).toBe("boolean");
        expect(typeof row.aspirated).toBe("boolean");
        expect(row).not.toHaveProperty("toneVariants");
      } else {
        expect(row.mouthPosition).toBeNull();
        expect(row.voiced).toBeNull();
        expect(row.aspirated).toBeNull();
        expect(row.toneVariants).toBeDefined();
        for (const key of TONE_KEYS) {
          expect(nonEmpty(row.toneVariants?.[key]), `${row.id} ${key}`).toBe(true);
        }
      }
    }
  });

  it("keeps every row's base keys non-empty", () => {
    for (const row of phonemes) {
      expect(["initial", "final"]).toContain(row.phonemeType);
      expect(nonEmpty(row.id)).toBe(true);
      expect(nonEmpty(row.pinyin)).toBe(true);
      expect(nonEmpty(row.type)).toBe(true);
      expect(nonEmpty(row.category)).toBe(true);
      expect(nonEmpty(row.pronunciationGuide)).toBe(true);
    }
  });

  it("groups initials before finals, each sorted by id ascending", () => {
    const firstFinal = phonemes.findIndex((row) => row.phonemeType === "final");
    expect(firstFinal).toBeGreaterThan(0);

    const initials = phonemes.slice(0, firstFinal);
    const finals = phonemes.slice(firstFinal);
    expect(initials.every((row) => row.phonemeType === "initial")).toBe(true);
    expect(finals.every((row) => row.phonemeType === "final")).toBe(true);

    const sorted = (rows: PinyinPhonemeRow[]) =>
      [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((r) => r.id);
    expect(initials.map((r) => r.id)).toEqual(sorted(initials));
    expect(finals.map((r) => r.id)).toEqual(sorted(finals));
  });
});
