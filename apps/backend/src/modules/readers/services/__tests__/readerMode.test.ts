/**
 * @file apps/backend/src/modules/readers/services/__tests__/readerMode.test.ts
 * @description Unit tests for the pure reader render-mode resolver (Epic 39 /
 * Story 39-1). Covers every precedence branch, the pivot-signal fixture
 * (false) and a fixture-true path, the mastery computation over one mastered
 * and one unmastered `audio_spoken` row, and the seam guards (no
 * `PIVOT_MASTERED_SPOKEN_MIN` import, no local mastery rule).
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { LEARNING_TRACKS, type MasteryEvidence } from "@mandarin/shared-constants";
import { READER_MODES, hasMasteredAudioSpoken, resolveReaderMode } from "../readerMode.js";
import { PIVOT_SIGNAL, createPivotSignal, type PivotSignal } from "../pivotSignal.js";

const READER_MODE_SOURCE = new URL("../readerMode.ts", import.meta.url);
const PIVOT_SIGNAL_SOURCE = new URL("../pivotSignal.ts", import.meta.url);
const READERS_SERVICES_DIR = path.dirname(fileURLToPath(READER_MODE_SOURCE));

/** Parse a module source into a TypeScript AST (the import graph is read from the tree, not from text). */
function parseModule(file: URL): ts.SourceFile {
  return ts.createSourceFile(
    fileURLToPath(file),
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
}

/** Every named or default binding a module imports, with the specifier it comes from. */
function importBindings(sourceFile: ts.SourceFile): Array<{ specifier: string; name: string }> {
  const bindings: Array<{ specifier: string; name: string }> = [];
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
      continue;
    }
    const specifier = statement.moduleSpecifier.text;
    const clause = statement.importClause;
    if (!clause) continue;
    if (clause.name) bindings.push({ specifier, name: clause.name.text });
    const named = clause.namedBindings;
    if (named && ts.isNamedImports(named)) {
      for (const element of named.elements) bindings.push({ specifier, name: element.name.text });
    }
  }
  return bindings;
}

/** Names a module declares at its top level (functions, variables, classes). */
function declaredTopLevelNames(sourceFile: ts.SourceFile): string[] {
  const names: string[] = [];
  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) names.push(statement.name.text);
    if (ts.isClassDeclaration(statement) && statement.name) names.push(statement.name.text);
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
      }
    }
  }
  return names;
}

const masteredAudio: MasteryEvidence = {
  skillDimension: "audio_spoken",
  stabilityDays: 21,
  productionSuccessCount: 3,
  productionSessionCount: 2,
};

const unmasteredAudio: MasteryEvidence = {
  skillDimension: "audio_spoken",
  stabilityDays: 5,
  productionSuccessCount: 1,
  productionSessionCount: 1,
};

describe("resolveReaderMode (Epic 39 / Story 39-1)", () => {
  describe("pivot precedence", () => {
    it("returns clean_hanzi when the pivot is reached, even on fast_casual with mastery", () => {
      expect(
        resolveReaderMode({
          track: LEARNING_TRACKS.FAST_CASUAL,
          pivotReached: true,
          hasMasteredAudioSpoken: true,
        }),
      ).toBe(READER_MODES.CLEAN_HANZI);
    });

    it("returns clean_hanzi when the pivot is reached for a guest", () => {
      expect(
        resolveReaderMode({ track: null, pivotReached: true, hasMasteredAudioSpoken: false }),
      ).toBe(READER_MODES.CLEAN_HANZI);
    });
  });

  describe("standard_hsk", () => {
    it("returns clean_hanzi with or without mastery", () => {
      expect(
        resolveReaderMode({
          track: LEARNING_TRACKS.STANDARD_HSK,
          pivotReached: false,
          hasMasteredAudioSpoken: false,
        }),
      ).toBe(READER_MODES.CLEAN_HANZI);
      expect(
        resolveReaderMode({
          track: LEARNING_TRACKS.STANDARD_HSK,
          pivotReached: false,
          hasMasteredAudioSpoken: true,
        }),
      ).toBe(READER_MODES.CLEAN_HANZI);
    });
  });

  describe("fast_casual", () => {
    it("returns rolling_preview when a word is mastered in audio_spoken", () => {
      expect(
        resolveReaderMode({
          track: LEARNING_TRACKS.FAST_CASUAL,
          pivotReached: false,
          hasMasteredAudioSpoken: true,
        }),
      ).toBe(READER_MODES.ROLLING_PREVIEW);
    });

    it("returns pinyin_assisted before any audio_spoken word is mastered", () => {
      expect(
        resolveReaderMode({
          track: LEARNING_TRACKS.FAST_CASUAL,
          pivotReached: false,
          hasMasteredAudioSpoken: false,
        }),
      ).toBe(READER_MODES.PINYIN_ASSISTED);
    });
  });

  describe("otherwise (guest and unknown track)", () => {
    it("returns pinyin_assisted for a null track (guest) even with mastery", () => {
      expect(
        resolveReaderMode({ track: null, pivotReached: false, hasMasteredAudioSpoken: true }),
      ).toBe(READER_MODES.PINYIN_ASSISTED);
    });

    it("returns pinyin_assisted for a null track without mastery", () => {
      expect(
        resolveReaderMode({ track: null, pivotReached: false, hasMasteredAudioSpoken: false }),
      ).toBe(READER_MODES.PINYIN_ASSISTED);
    });

    it("returns pinyin_assisted for a track outside the closed set", () => {
      expect(
        resolveReaderMode({
          track: "unknown_track",
          pivotReached: false,
          hasMasteredAudioSpoken: true,
        }),
      ).toBe(READER_MODES.PINYIN_ASSISTED);
    });
  });

  it("uses the epic wire values, not research aliases", () => {
    expect(Object.values(READER_MODES)).toEqual([
      "pinyin_assisted",
      "rolling_preview",
      "clean_hanzi",
    ]);
  });
});

describe("PivotSignal injection token (Epic 39 / Story 39-1)", () => {
  it("is a named string token", () => {
    expect(PIVOT_SIGNAL).toBe("PIVOT_SIGNAL");
  });

  it("createPivotSignal delegates each read to the pivot status (Story 40-5)", async () => {
    const source = {
      isPivotReached: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
    };
    const signal = createPivotSignal(source);

    await expect(signal.isPivotReached("user-1")).resolves.toBe(false);
    await expect(signal.isPivotReached("user-1")).resolves.toBe(true);
    expect(source.isPivotReached).toHaveBeenCalledWith("user-1");
  });

  it("a fixture-true signal makes clean_hanzi win over a fast_casual mastered learner", async () => {
    const reachedFixture: PivotSignal = { isPivotReached: async () => true };
    const pivotReached = await reachedFixture.isPivotReached("user-1");

    expect(
      resolveReaderMode({
        track: LEARNING_TRACKS.FAST_CASUAL,
        pivotReached,
        hasMasteredAudioSpoken: true,
      }),
    ).toBe(READER_MODES.CLEAN_HANZI);
  });
});

describe("hasMasteredAudioSpoken (Epic 39 / Story 39-1)", () => {
  it("is true when one audio_spoken row is mastered and one is not", () => {
    expect(hasMasteredAudioSpoken([masteredAudio, unmasteredAudio])).toBe(true);
  });

  it("is false when every audio_spoken row is unmastered", () => {
    expect(hasMasteredAudioSpoken([unmasteredAudio])).toBe(false);
  });

  it("is false for an empty evidence list", () => {
    expect(hasMasteredAudioSpoken([])).toBe(false);
  });

  it("ignores rows in other dimensions even when their counts meet the thresholds", () => {
    expect(
      hasMasteredAudioSpoken([
        {
          skillDimension: "digital_recognition",
          stabilityDays: 30,
          productionSuccessCount: 9,
          productionSessionCount: 9,
        },
      ]),
    ).toBe(false);
  });
});

describe("Epic 39 seam guards (Story 39-1)", () => {
  // Import-graph checks: the bindings each module imports, read from the AST, are asserted,
  // not substrings of the source text.
  const resolverAst = parseModule(READER_MODE_SOURCE);
  const pivotAst = parseModule(PIVOT_SIGNAL_SOURCE);

  it("does not import PIVOT_MASTERED_SPOKEN_MIN into the resolver or the pivot signal (Epic 40 owns it)", () => {
    expect(importBindings(resolverAst).map((binding) => binding.name)).not.toContain(
      "PIVOT_MASTERED_SPOKEN_MIN",
    );
    expect(importBindings(pivotAst).map((binding) => binding.name)).not.toContain(
      "PIVOT_MASTERED_SPOKEN_MIN",
    );
    expect(declaredTopLevelNames(pivotAst)).not.toContain("PIVOT_MASTERED_SPOKEN_MIN");
  });

  it("imports isMastered from the shared package", () => {
    expect(importBindings(resolverAst)).toContainEqual({
      specifier: "@mandarin/shared-constants",
      name: "isMastered",
    });
  });

  it("declares no local mastery rule in any readers service module", () => {
    const sharedMasteryNames = ["MASTERY_THRESHOLDS", "isMastered", "getStudiedSet"];
    const serviceFiles = readdirSync(READERS_SERVICES_DIR)
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".d.ts"))
      .map((name) => path.join(READERS_SERVICES_DIR, name));

    for (const file of serviceFiles) {
      const declared = declaredTopLevelNames(
        ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true),
      );
      for (const name of sharedMasteryNames) {
        expect(
          declared,
          `${path.basename(file)} must import ${name}, not declare it`,
        ).not.toContain(name);
      }
    }
  });
});
