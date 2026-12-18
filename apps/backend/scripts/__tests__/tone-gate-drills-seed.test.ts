/**
 * @file apps/backend/scripts/__tests__/tone-gate-drills-seed.test.ts
 * @description Data guard for Epic 29 / Story 29.1 — the 20-item minimal-pair
 *   tone-gate drill dataset (reads files only, no DB).
 *
 * Pins: exactly 20 inert items (gate-01…gate-20), one tone contrast per pair,
 * no scoring/pass/threshold fields, the `TonePair` sandhi rows untouched at 6,
 * and manifest agreement (entry count + sha256).
 */
import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../../");
const PHASE2_DIR = path.join(REPO_ROOT, "content/seed/phase2");

const DRILL_FILE = path.join(PHASE2_DIR, "tone-gate-drills.json");
const TONE_PAIRS_FILE = path.join(PHASE2_DIR, "tone-pairs.json");
const MANIFEST_FILE = path.join(REPO_ROOT, "content/seed/manifest.json");

interface ToneGateDrillRow {
  id: string;
  chinese: string;
  firstPinyin: string;
  secondPinyin: string;
  firstTone: number;
  secondTone: number;
  tonePattern: string;
  audioRef: string;
}

const drills = JSON.parse(fs.readFileSync(DRILL_FILE, "utf-8")) as ToneGateDrillRow[];

const ALLOWED_KEYS = [
  "id",
  "chinese",
  "firstPinyin",
  "secondPinyin",
  "firstTone",
  "secondTone",
  "tonePattern",
  "audioRef",
];

const FORBIDDEN_KEY_PATTERN = /score|pass|fail|threshold|attempt|result|grade/i;

/** Strip tone diacritics so two syllables can be compared as segmental bases. */
function segmentalBase(pinyin: string): string {
  return pinyin
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const TONE_MARKS: Record<number, string> = {
  1: "\u0304", // macron (ā)
  2: "\u0301", // acute (á)
  3: "\u030c", // caron (ǎ)
  4: "\u0300", // grave (à)
};

describe("tone-gate drills seed (Story 29.1)", () => {
  it("holds exactly 20 items with stable ids gate-01…gate-20", () => {
    expect(Array.isArray(drills)).toBe(true);
    expect(drills).toHaveLength(20);
    expect(drills.map((row) => row.id)).toEqual(
      Array.from({ length: 20 }, (_, i) => `gate-${String(i + 1).padStart(2, "0")}`),
    );
    expect(new Set(drills.map((row) => row.id)).size).toBe(20);
    expect(new Set(drills.map((row) => row.chinese)).size).toBe(20);
  });

  it("gives each item the full inert field set and no scoring fields", () => {
    for (const row of drills) {
      expect(Object.keys(row).sort()).toEqual([...ALLOWED_KEYS].sort());
      for (const key of Object.keys(row)) {
        expect(FORBIDDEN_KEY_PATTERN.test(key), `${row.id} has forbidden key "${key}"`).toBe(false);
      }
      expect(row.chinese).toMatch(/^[\u4e00-\u9fff]{2}$/);
      expect(row.firstPinyin.trim().length).toBeGreaterThan(0);
      expect(row.secondPinyin.trim().length).toBeGreaterThan(0);
      expect(row.audioRef.trim().length).toBeGreaterThan(0);
      expect(row.audioRef).toContain(row.id);
    }
  });

  it("records a tone contrast per syllable that matches the dictionary pinyin marks", () => {
    for (const row of drills) {
      expect([1, 2, 3, 4]).toContain(row.firstTone);
      expect([1, 2, 3, 4]).toContain(row.secondTone);
      expect(row.firstTone).not.toBe(row.secondTone);
      expect(row.tonePattern).toBe(`${row.firstTone}+${row.secondTone}`);
      expect(segmentalBase(row.firstPinyin)).toBe(segmentalBase(row.secondPinyin));
      expect(row.firstPinyin.normalize("NFD")).toContain(TONE_MARKS[row.firstTone]);
      expect(row.secondPinyin.normalize("NFD")).toContain(TONE_MARKS[row.secondTone]);
    }
  });

  it("leaves the 6 sandhi TonePair rows untouched", () => {
    const tonePairs = JSON.parse(fs.readFileSync(TONE_PAIRS_FILE, "utf-8")) as Array<{
      id: string;
    }>;
    expect(tonePairs).toHaveLength(6);
    expect(tonePairs.map((row) => row.id)).toEqual([
      "pair-1",
      "pair-2",
      "pair-3",
      "pair-4",
      "pair-5",
      "pair-6",
    ]);
    // The drill ids never reuse the sandhi pair ids.
    expect(drills.some((row) => row.id.startsWith("pair-"))).toBe(false);
  });

  it("agrees with content/seed/manifest.json (entry count + sha256)", () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, "utf-8")) as {
      phase2: Record<string, { entries: number; sha256: string }>;
    };
    const actualSha = crypto.createHash("sha256").update(fs.readFileSync(DRILL_FILE)).digest("hex");
    expect(manifest.phase2["tone-gate-drills.json"]).toEqual({
      entries: 20,
      sha256: actualSha,
    });
    // Existing manifest expectations are preserved by the regeneration.
    expect(manifest.phase2["pinyin-phonemes.json"].entries).toBe(59);
    expect(manifest.phase2["character-tags.json"].entries).toBe(100);
    expect(manifest.phase2["word-tags.json"].entries).toBe(200);
    expect(manifest.phase2["grammar-patterns.json"].entries).toBe(153);
    expect(manifest.phase2["tone-pairs.json"].entries).toBe(6);
  });
});
