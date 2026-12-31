/**
 * @file apps/backend/scripts/verify/verify-seed-counts.ts
 * @description Seed-count gate for Epic 28 (extended by Epic 29 / Story 29.1):
 *   verifies the 27 unfiltered table totals plus the five dataset counts,
 *   agrees with content/seed/manifest.json
 *   for the file-representable counts, and exits non-zero on any failure.
 *
 * Database requirement: the CLI queries Prisma, so it runs only against a seeded
 * database. The `--actual <path>` flag reads a JSON snapshot
 * (`{ tables, dataset }`) from disk instead of querying Prisma — the
 * negative-test seam; the manifest is still read from disk in both modes. The
 * pure evaluator below has no Prisma import.
 *
 * The five settled expectations (Epic 28):
 *   - PinyinPhoneme 59 rows (21 initials + 38 finals)
 *   - 102 Character.isHskHandwritingSubset flags (100 + 茶 and 喝, Epic 55 / Story 55-1)
 *   - 200 non-null Word.casualSpokenRank values
 *   - HSK 1-2 word→character coverage against the >= 500 floor (D1, settled
 *     2026-12-14), with zero unlinked and zero unresolved words
 *   - 148 HSK 1-2 GrammarPattern rows (D3, settled 2026-12-14; L1 60 + L2 88 of
 *     153 after the Epic 35 / Story 35-10 HSK 2 batch), with zero hskLevel: null
 *     rows
 *
 * Manifest agreement covers the counts a per-file `{ entries, sha256 }` record
 * can carry: pinyin-phonemes.json (59), character-tags.json (100),
 * word-tags.json (200), grammar-patterns.json (153 total patterns) and
 * tone-gate-drills.json (20 drills, Epic 29 / Story 29.1). The two
 * filtered counts — the HSK 1-2 coverage figure and the 148-of-153 grammar
 * subset — are NOT asserted against the manifest and remain an open
 * implementation question for the architect: the manifest records only
 * `{ entries, sha256 }` per file, and teaching the checksum generator to emit
 * filtered counts is out of scope for Story 28.10 (Business Rule 6).
 */
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { checkHskWordCharacterCoverage } from "./word-character-coverage.js";

export interface SeedDatasetCounts {
  phonemeTotal: number;
  phonemeInitials: number;
  phonemeFinals: number;
  handwritingSubset: number;
  casualSpokenRank: number;
  hskCoverageWords: number;
  hskCoverageUnlinked: number;
  hskCoverageUnresolved: number;
  grammarHsk1To2: number;
  grammarNullHskLevel: number;
}

export interface SeedCountsSnapshot {
  tables: Record<string, number>;
  dataset: SeedDatasetCounts;
}

export interface SeedManifestEntry {
  entries?: number;
  sha256?: string;
}

export interface SeedManifest {
  phase2?: Record<string, SeedManifestEntry>;
}

export interface SeedCountEvaluation {
  ok: boolean;
  lines: string[];
  failures: string[];
}

// Expected counts:
// Phase 2 has 149 extra junction rows (139 words appear more than once in the
// HSK source): 99 are distinct-level tags and 50 are same-level duplicates.
// Since Epic 27 / Story 27-6 the key is @@id([wordId, hskLevel]), so the 99
// multi-level tags survive and only the 50 same-level duplicates collapse:
// 10,959 words (10,943 + 16 added by Epic 54 / Story 54-1) + 99 = 11,058 rows.
// skipDuplicates handles the rest.
export const EXPECTED_TABLE_COUNTS: Record<string, number> = {
  Character: 103006,
  Radical: 20,
  Tone: 5,
  PinyinPhoneme: 59,
  TonePair: 6,
  ToneGateDrill: 20, // Epic 29 / Story 29.1 — 20 inert minimal-pair drills
  QuickTestQuestion: 10, // Epic 55 / Story 55-6 — the authored 10-question quick test
  ToneRule: 3,
  PinyinSyllable: 2045,
  MeasureWord: 52,
  Component: 1777,
  Passage: 18, // six original texts + 12 Epic 54 / Story 54-1 HSK 1-2 texts
  Word: 10959, // 11092 entries - 149 duplicate IDs + 16 Story 54-1 dictionary additions
  CharacterReading: 15582,
  CharacterRadical: 2798,
  CharacterHskLevel: 2971,
  WordHskLevel: 11058, // 10,959 distinct words + 99 multi-level tags (Epic 27; +16 Story 54-1)
  WordCharacter: 21752, // 22047 entries - 332 @@unique violations (+37 rows for the 16 Story 54-1 words)
  PinyinCharacterMapping: 11798, // 11797 genuine CEDICT-derived + 1 synthesized curated row (bai → 掰)
  MeasureWordWord: 135,
  CharacterComponent: 15742,
  PhoneticCluster: 12,
  PhoneticClusterMember: 254,
  StrokeCategory: 5,
  StrokeExtendedType: 8,
  StrokeOrderRule: 5,
  StrokeCategoryOrderRule: 9,
  User: 2,
};

export const EXPECTED_DATASET_COUNTS = {
  phonemeTotal: 59,
  phonemeInitials: 21,
  phonemeFinals: 38,
  handwritingSubset: 102,
  casualSpokenRank: 200,
  hskCoverageFloor: 500,
  grammarHsk1To2: 148,
  grammarNullHskLevel: 0,
} as const;

export const EXPECTED_MANIFEST_ENTRIES: Record<string, number> = {
  "pinyin-phonemes.json": 59,
  "character-tags.json": 102,
  "word-tags.json": 200,
  "grammar-patterns.json": 153,
  "tone-gate-drills.json": 20,
  "quick-test-questions.json": 10,
};

/**
 * Evaluate a seed-count snapshot against the expectations and the manifest.
 * Pure: no Prisma, no filesystem — the CLI gathers the inputs.
 */
export function evaluateSeedCounts(
  actual: SeedCountsSnapshot,
  manifest: SeedManifest,
): SeedCountEvaluation {
  const lines: string[] = [];
  const failures: string[] = [];

  const pass = (message: string): void => {
    lines.push(`  ✅ ${message}`);
  };
  const fail = (message: string): void => {
    failures.push(message);
    lines.push(`  ❌ ${message}`);
  };
  const checkEquals = (label: string, actualValue: number, expected: number): void => {
    if (actualValue === expected) {
      pass(`${label} ${actualValue} (expected ${expected})`);
    } else {
      fail(`${label} ${actualValue} (expected ${expected}, diff ${actualValue - expected})`);
    }
  };

  for (const [table, expected] of Object.entries(EXPECTED_TABLE_COUNTS)) {
    const actualValue = actual.tables[table];
    if (actualValue === undefined) {
      failures.push(`${table} missing from actual counts (expected ${expected})`);
      lines.push(`  ❌ ${table.padEnd(25)} ${"missing".padStart(8)} (expected ${expected})`);
      continue;
    }
    const match = actualValue === expected;
    const diff = match ? "" : ` (expected ${expected}, diff ${actualValue - expected})`;
    lines.push(
      `  ${match ? "✅" : "❌"} ${table.padEnd(25)} ${String(actualValue).padStart(8)}${diff}`,
    );
    if (!match) {
      failures.push(
        `${table} ${actualValue} (expected ${expected}, diff ${actualValue - expected})`,
      );
    }
  }

  const dataset = actual.dataset;
  const expectedDataset = EXPECTED_DATASET_COUNTS;

  // 1. PinyinPhoneme — 59 rows (21 initials + 38 finals).
  checkEquals("PinyinPhoneme total", dataset.phonemeTotal, expectedDataset.phonemeTotal);
  checkEquals("PinyinPhoneme initials", dataset.phonemeInitials, expectedDataset.phonemeInitials);
  checkEquals("PinyinPhoneme finals", dataset.phonemeFinals, expectedDataset.phonemeFinals);

  // 2. 102 Character.isHskHandwritingSubset flags.
  checkEquals(
    "Character isHskHandwritingSubset",
    dataset.handwritingSubset,
    expectedDataset.handwritingSubset,
  );

  // 3. 200 non-null Word.casualSpokenRank values.
  checkEquals(
    "Word casualSpokenRank non-null",
    dataset.casualSpokenRank,
    expectedDataset.casualSpokenRank,
  );

  // 4. HSK 1-2 word→character coverage — settled floor (D1).
  const coverageFailures: string[] = [];
  if (dataset.hskCoverageWords < expectedDataset.hskCoverageFloor) {
    coverageFailures.push(
      `HSK 1-2 word→character coverage ${dataset.hskCoverageWords} covered is below the floor of ${expectedDataset.hskCoverageFloor}`,
    );
  }
  if (dataset.hskCoverageUnlinked !== 0) {
    coverageFailures.push(
      `HSK 1-2 word→character coverage has ${dataset.hskCoverageUnlinked} unlinked word(s) (expected 0)`,
    );
  }
  if (dataset.hskCoverageUnresolved !== 0) {
    coverageFailures.push(
      `HSK 1-2 word→character coverage has ${dataset.hskCoverageUnresolved} unresolved word(s) (expected 0)`,
    );
  }
  if (coverageFailures.length === 0) {
    pass(
      `HSK 1-2 word→character coverage ${dataset.hskCoverageWords} covered (floor ≥${expectedDataset.hskCoverageFloor}; unlinked 0, unresolved 0)`,
    );
  } else {
    for (const message of coverageFailures) fail(message);
  }

  // 5. 148 HSK 1-2 GrammarPattern rows (D3; L1 60 + L2 88 after Story 35-10),
  //    and zero hskLevel: null rows.
  checkEquals("GrammarPattern HSK 1-2", dataset.grammarHsk1To2, expectedDataset.grammarHsk1To2);
  checkEquals(
    "GrammarPattern hskLevel null",
    dataset.grammarNullHskLevel,
    expectedDataset.grammarNullHskLevel,
  );

  // Manifest agreement — the three file-representable counts plus the
  // grammar-patterns total. The two filtered counts have no manifest entry.
  const phase2 = manifest?.phase2 ?? {};
  for (const [file, expected] of Object.entries(EXPECTED_MANIFEST_ENTRIES)) {
    const entry = phase2[file];
    const label = `manifest phase2["${file}"].entries`;
    if (!entry || typeof entry.entries !== "number") {
      fail(`${label} missing (expected ${expected})`);
      continue;
    }
    checkEquals(label, entry.entries, expected);
  }

  return { ok: failures.length === 0, lines, failures };
}

// ── CLI ─────────────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_PATH = path.resolve(__dirname, "../../../../content/seed/manifest.json");

function parseActualPath(argv: string[]): string | null {
  const index = argv.indexOf("--actual");
  if (index === -1) return null;
  const value = argv[index + 1];
  if (!value) throw new Error("--actual requires a path");
  return value;
}

function readable(filePath: string): boolean {
  try {
    readFileSync(filePath);
    return true;
  } catch {
    return false;
  }
}

function resolveActualPath(input: string): string {
  const fromCwd = path.resolve(process.cwd(), input);
  if (readable(fromCwd)) return fromCwd;
  const fromBackend = path.resolve(__dirname, "../..", input);
  if (readable(fromBackend)) return fromBackend;
  return fromCwd;
}

async function collectLiveCounts(): Promise<{
  snapshot: SeedCountsSnapshot;
  coverageDetail: string;
}> {
  const { prisma } = await import("../client.js");
  try {
    const tables: Record<string, number> = {
      Character: await prisma.character.count(),
      Radical: await prisma.radical.count(),
      Tone: await prisma.tone.count(),
      PinyinPhoneme: await prisma.pinyinPhoneme.count(),
      TonePair: await prisma.tonePair.count(),
      ToneGateDrill: await prisma.toneGateDrill.count(),
      QuickTestQuestion: await prisma.quickTestQuestion.count(),
      ToneRule: await prisma.toneRule.count(),
      PinyinSyllable: await prisma.pinyinSyllable.count(),
      MeasureWord: await prisma.measureWord.count(),
      Component: await prisma.component.count(),
      Passage: await prisma.passage.count(),
      Word: await prisma.word.count(),
      CharacterReading: await prisma.characterReading.count(),
      CharacterRadical: await prisma.characterRadical.count(),
      CharacterHskLevel: await prisma.characterHskLevel.count(),
      WordHskLevel: await prisma.wordHskLevel.count(),
      WordCharacter: await prisma.wordCharacter.count(),
      PinyinCharacterMapping: await prisma.pinyinCharacterMapping.count(),
      MeasureWordWord: await prisma.measureWordWord.count(),
      CharacterComponent: await prisma.characterComponent.count(),
      PhoneticCluster: await prisma.phoneticCluster.count(),
      PhoneticClusterMember: await prisma.phoneticClusterMember.count(),
      StrokeCategory: await prisma.strokeCategory.count(),
      StrokeExtendedType: await prisma.strokeExtendedType.count(),
      StrokeOrderRule: await prisma.strokeOrderRule.count(),
      StrokeCategoryOrderRule: await prisma.strokeCategoryOrderRule.count(),
      User: await prisma.user.count(),
    };

    const phonemeInitials = await prisma.pinyinPhoneme.count({
      where: { phonemeType: "initial" },
    });
    const phonemeFinals = await prisma.pinyinPhoneme.count({
      where: { phonemeType: "final" },
    });
    const handwritingSubset = await prisma.character.count({
      where: { isHskHandwritingSubset: true },
    });
    const casualSpokenRank = await prisma.word.count({
      where: { casualSpokenRank: { not: null } },
    });
    const grammarHsk1To2 = await prisma.grammarPattern.count({
      where: { hskLevel: { in: [1, 2] } },
    });
    const grammarNullHskLevel = await prisma.grammarPattern.count({
      where: { hskLevel: null },
    });

    const hskWordLevels = await prisma.wordHskLevel.findMany({
      where: { hskLevel: { in: [1, 2] } },
      select: { wordId: true, hskLevel: true },
    });
    const hskWordIds = [...new Set(hskWordLevels.map((r) => r.wordId))];
    const words = await prisma.word.findMany({
      where: { id: { in: hskWordIds } },
      select: { id: true, simplified: true },
    });
    const wordCharacters = await prisma.wordCharacter.findMany({
      where: { wordId: { in: hskWordIds } },
      select: { wordId: true, characterId: true },
    });
    const characterIds = [...new Set(wordCharacters.map((wc) => wc.characterId))];
    const characters = await prisma.character.findMany({
      where: { id: { in: characterIds } },
      select: { id: true, glyph: true },
    });

    const coverage = checkHskWordCharacterCoverage({
      hskWordLevels,
      words,
      wordCharacters,
      characters,
    });

    return {
      snapshot: {
        tables,
        dataset: {
          phonemeTotal: tables.PinyinPhoneme,
          phonemeInitials,
          phonemeFinals,
          handwritingSubset,
          casualSpokenRank,
          hskCoverageWords: coverage.coveredWords,
          hskCoverageUnlinked: coverage.unlinkedWordIds.length,
          hskCoverageUnresolved: coverage.unresolvedWordIds.length,
          grammarHsk1To2,
          grammarNullHskLevel,
        },
      },
      coverageDetail: `HSK 1-2 coverage detail: covered ${coverage.coveredWords} / distinct ${coverage.hskDistinctWords} distinct words / ${coverage.hskJunctionRows} junction rows`,
    };
  } finally {
    await prisma.$disconnect();
  }
}

async function main(): Promise<void> {
  const actualPath = parseActualPath(process.argv.slice(2));
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf-8")) as SeedManifest;

  let snapshot: SeedCountsSnapshot;
  let coverageDetail: string | null = null;
  if (actualPath) {
    const resolved = resolveActualPath(actualPath);
    const parsed = JSON.parse(readFileSync(resolved, "utf-8")) as Partial<SeedCountsSnapshot>;
    if (!parsed || typeof parsed !== "object" || !parsed.tables || !parsed.dataset) {
      throw new Error(`--actual snapshot at ${resolved} must have { tables, dataset }`);
    }
    snapshot = parsed as SeedCountsSnapshot;
    console.log(`(snapshot mode: ${resolved})`);
  } else {
    const live = await collectLiveCounts();
    snapshot = live.snapshot;
    coverageDetail = live.coverageDetail;
  }

  const result = evaluateSeedCounts(snapshot, manifest);

  console.log("\n=== Verification Counts ===");
  for (const line of result.lines) console.log(line);
  if (coverageDetail) console.log(`  ℹ️  ${coverageDetail}`);
  console.log(`\n${result.ok ? "✅ All counts match!" : "❌ Some counts differ!"}`);

  process.exitCode = result.ok ? 0 : 1;
}

// Only run the CLI when executed directly (not when imported by tests).
const isMain =
  !!process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
