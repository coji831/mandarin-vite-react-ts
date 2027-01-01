/**
 * @file apps/backend/scripts/__tests__/verify-seed-counts.test.ts
 * @description Unit tests for the pure evaluator in verify-seed-counts.ts
 *   (Epic 28 / Story 28.10). Covers a passing snapshot, each of the five
 *   dataset counts reduced one at a time, and a manifest disagreement.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  evaluateSeedCounts,
  EXPECTED_DATASET_COUNTS,
  EXPECTED_MANIFEST_ENTRIES,
  EXPECTED_TABLE_COUNTS,
  type SeedCountsSnapshot,
  type SeedManifest,
} from "../verify/verify-seed-counts.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function passingSnapshot(): SeedCountsSnapshot {
  return {
    tables: { ...EXPECTED_TABLE_COUNTS },
    dataset: {
      phonemeTotal: 59,
      phonemeInitials: 21,
      phonemeFinals: 38,
      handwritingSubset: 102,
      casualSpokenRank: 200,
      hskCoverageWords: 1244,
      hskCoverageUnlinked: 0,
      hskCoverageUnresolved: 0,
      grammarHsk1To2: 148,
      grammarNullHskLevel: 0,
    },
  };
}

function passingManifest(): SeedManifest {
  return {
    phase2: Object.fromEntries(
      Object.entries(EXPECTED_MANIFEST_ENTRIES).map(([file, entries]) => [
        file,
        { entries, sha256: "0".repeat(64) },
      ]),
    ),
  };
}

describe("evaluateSeedCounts", () => {
  it("passes when all 27 tables, five dataset counts and manifest entries agree", () => {
    const result = evaluateSeedCounts(passingSnapshot(), passingManifest());
    expect(result.ok).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.lines.every((line) => line.includes("✅"))).toBe(true);
    expect(EXPECTED_TABLE_COUNTS.PinyinPhoneme).toBe(59);
    expect(EXPECTED_TABLE_COUNTS.ToneGateDrill).toBe(20);
    expect(Object.keys(EXPECTED_TABLE_COUNTS)).toHaveLength(28);
    expect(EXPECTED_TABLE_COUNTS.QuickTestQuestion).toBe(10);
    expect(EXPECTED_DATASET_COUNTS.hskCoverageFloor).toBe(500);
    expect(EXPECTED_DATASET_COUNTS.grammarHsk1To2).toBe(148);
    expect(EXPECTED_MANIFEST_ENTRIES["grammar-patterns.json"]).toBe(153);
  });

  it("fails when ToneGateDrill is reduced to 19", () => {
    const snapshot = passingSnapshot();
    snapshot.tables.ToneGateDrill = 19;
    const result = evaluateSeedCounts(snapshot, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain("ToneGateDrill 19 (expected 20, diff -1)");
  });

  it("fails when handwritingSubset is reduced to 101", () => {
    const snapshot = passingSnapshot();
    snapshot.dataset.handwritingSubset = 101;
    const result = evaluateSeedCounts(snapshot, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain(
      "Character isHskHandwritingSubset 101 (expected 102, diff -1)",
    );
  });

  it("fails when casualSpokenRank is reduced to 199", () => {
    const snapshot = passingSnapshot();
    snapshot.dataset.casualSpokenRank = 199;
    const result = evaluateSeedCounts(snapshot, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain("Word casualSpokenRank non-null 199");
  });

  it("fails when phonemeTotal is reduced to 58", () => {
    const snapshot = passingSnapshot();
    snapshot.dataset.phonemeTotal = 58;
    const result = evaluateSeedCounts(snapshot, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain("PinyinPhoneme total 58");
  });

  it("fails when initials or finals deviate from 21 / 38", () => {
    const noInitial = passingSnapshot();
    noInitial.dataset.phonemeInitials = 20;
    const initialResult = evaluateSeedCounts(noInitial, passingManifest());
    expect(initialResult.ok).toBe(false);
    expect(initialResult.failures.join("\n")).toContain("PinyinPhoneme initials 20");

    const noFinal = passingSnapshot();
    noFinal.dataset.phonemeFinals = 37;
    const finalResult = evaluateSeedCounts(noFinal, passingManifest());
    expect(finalResult.ok).toBe(false);
    expect(finalResult.failures.join("\n")).toContain("PinyinPhoneme finals 37");
  });

  it("fails when HSK 1-2 coverage is below the 500 floor", () => {
    const snapshot = passingSnapshot();
    snapshot.dataset.hskCoverageWords = 499;
    const result = evaluateSeedCounts(snapshot, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain("coverage 499 covered");
  });

  it("fails when HSK 1-2 coverage has unlinked or unresolved words", () => {
    const unlinked = passingSnapshot();
    unlinked.dataset.hskCoverageUnlinked = 1;
    expect(evaluateSeedCounts(unlinked, passingManifest()).ok).toBe(false);

    const unresolved = passingSnapshot();
    unresolved.dataset.hskCoverageUnresolved = 1;
    const result = evaluateSeedCounts(unresolved, passingManifest());
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain("1 unresolved word(s)");
  });

  it("fails when HSK 1-2 grammar rows drop to 147 or a null hskLevel appears", () => {
    const fewer = passingSnapshot();
    fewer.dataset.grammarHsk1To2 = 147;
    const fewerResult = evaluateSeedCounts(fewer, passingManifest());
    expect(fewerResult.ok).toBe(false);
    expect(fewerResult.failures.join("\n")).toContain("GrammarPattern HSK 1-2 147");

    const nullLevel = passingSnapshot();
    nullLevel.dataset.grammarNullHskLevel = 1;
    const nullResult = evaluateSeedCounts(nullLevel, passingManifest());
    expect(nullResult.ok).toBe(false);
    expect(nullResult.failures.join("\n")).toContain("GrammarPattern hskLevel null 1");
  });

  it("fails when the manifest disagrees with a count", () => {
    const manifest = passingManifest();
    manifest.phase2!["pinyin-phonemes.json"].entries = 50;
    const result = evaluateSeedCounts(passingSnapshot(), manifest);
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain(
      'manifest phase2["pinyin-phonemes.json"].entries 50 (expected 59, diff -9)',
    );
  });

  it("fails when a manifest entry is missing", () => {
    const manifest = passingManifest();
    delete manifest.phase2!["grammar-patterns.json"];
    const result = evaluateSeedCounts(passingSnapshot(), manifest);
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain(
      'manifest phase2["grammar-patterns.json"].entries missing (expected 153)',
    );
  });

  it("fails the committed reduced fixture on handwritingSubset against the real manifest", () => {
    const fixturePath = path.resolve(__dirname, "fixtures/verify-seed-counts.reduced.json");
    const manifestPath = path.resolve(__dirname, "../../../../content/seed/manifest.json");
    const snapshot = JSON.parse(fs.readFileSync(fixturePath, "utf-8")) as SeedCountsSnapshot;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as SeedManifest;

    const result = evaluateSeedCounts(snapshot, manifest);
    expect(result.ok).toBe(false);
    expect(result.failures.join("\n")).toContain(
      "Character isHskHandwritingSubset 99 (expected 102, diff -3)",
    );
  });
});
