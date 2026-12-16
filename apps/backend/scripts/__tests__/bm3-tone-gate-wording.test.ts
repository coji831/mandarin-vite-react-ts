/**
 * @file apps/backend/scripts/__tests__/bm3-tone-gate-wording.test.ts
 * @description Doc test for Epic 29 / Story 29.0 — locks the tone-gate wording
 *   to the canonical BM-3 row in `docs/business/business-model.md`
 *   (owner-approved 2026-12-12), located by its row id so unrelated edits above
 *   it cannot drift the anchor. That row is the rule text; the change-log rows
 *   at `:20` and `:258` are shorter summaries and are not the comparison
 *   target.
 *
 * The five BM-3 elements are the same five recorded in
 * `docs/issue-implementation/epic-29-shared-pinyin-tone-gate/story-29-0-br-pack-and-bm3-doc-test.md`
 * ("What the BM-3 doc test asserts"). If BM-3 or the gate's BR/epic wording
 * drifts, this test fails.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../../../");

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relativePath), "utf-8");
}

/**
 * Normalize markdown for phrase matching: strip emphasis and inline-code
 * markers, collapse all whitespace (including line breaks) and lowercase. Keeps
 * em dashes and punctuation so the wording itself must still match.
 */
function normalize(markdown: string): string {
  return markdown.replace(/\*\*/g, "").replace(/`/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

interface Bm3Element {
  name: string;
  /** Locked wording from the canonical BM-3 row in `business-model.md` (normalized before compare). */
  locked: string;
  /** Wording the ruling epic (`docs/planning/epics/epic-29.md`) must carry for this element. */
  epicAnchors: string[];
}

const BM3_ELEMENTS: Bm3Element[] = [
  {
    name: "Prerequisite scope",
    locked:
      "the shared Pinyin and tone-pair module must be completed before track-specific study queues open",
    epicAnchors: ["every learner, guest included", "unlocks track-specific study queues"],
  },
  {
    name: "Not a wall",
    locked:
      "not a content wall and not a paid wall — every visitor, guest included, may pass it, and no payment unlocks it",
    epicAnchors: [
      "every learner, guest included",
      "guests can pass it and are never blocked by quota",
    ],
  },
  {
    name: "L2 unchanged",
    locked: "L2's prohibition on phase and progression walls is unchanged",
    epicAnchors: ["the lock is narrow", "browsing is never gated"],
  },
  {
    name: "Enforcement",
    locked: "server-side (`tone_gate_passed` on the learner record), never a client flag",
    epicAnchors: [
      "server-side enforcement on the learner record; a client flag is not enforcement",
    ],
  },
  {
    name: "Consequence",
    locked:
      "A gate that measures nothing is worse than no gate — it ships with the ASR tone-pair scorer, not before",
    epicAnchors: ["a gate that measures nothing is worse than no gate"],
  },
];

function missingPhrases(text: string, phrases: string[]): string[] {
  const normalized = normalize(text);
  return phrases.filter((phrase) => !normalized.includes(normalize(phrase)));
}

/** All BM-3 elements absent from a doc, as "Name: missing phrase" strings. */
function missingBm3Elements(text: string): string[] {
  const failures: string[] = [];
  for (const element of BM3_ELEMENTS) {
    if (missingPhrases(text, [element.locked]).length > 0) {
      failures.push(`${element.name}: missing "${element.locked}"`);
    }
  }
  return failures;
}

/** Epic-level anchors absent from the ruling epic. */
function missingEpicAnchors(text: string): string[] {
  const failures: string[] = [];
  for (const element of BM3_ELEMENTS) {
    const present = element.epicAnchors.some(
      (anchor) => missingPhrases(text, [anchor]).length === 0,
    );
    if (!present) {
      failures.push(
        `${element.name}: none of ${element.epicAnchors.map((a) => `"${a}"`).join(", ")}`,
      );
    }
  }
  return failures;
}

const BM3_PATH = "docs/business/business-model.md";
const BR_README_PATH = "docs/business-requirements/epic-29-shared-pinyin-tone-gate/README.md";
const STORY_29_0_IMP_PATH =
  "docs/issue-implementation/epic-29-shared-pinyin-tone-gate/story-29-0-br-pack-and-bm3-doc-test.md";
const EPIC_29_PATH = "docs/planning/epics/epic-29.md";

const businessModel = readRepoFile(BM3_PATH);
const businessModelLines = businessModel.split(/\r?\n/);
/** The canonical locked BM-3 rule row, located by id rather than a line number. */
const bm3Line = businessModelLines.find((line) => line.startsWith("| **BM-3** |")) ?? "";

describe("BM-3 tone-gate wording doc test (Story 29.0)", () => {
  it("finds the canonical BM-3 row in business-model.md with all five locked elements", () => {
    expect(bm3Line).toContain("| **BM-3** |");
    expect(bm3Line).toContain("LOCKED");
    expect(normalize(bm3Line)).toContain("enforcement is server-side");
    expect(missingBm3Elements(bm3Line)).toEqual([]);
  });

  it("keeps the BR pack's BM-3 quote aligned with the locked rule (all five elements)", () => {
    const brReadme = readRepoFile(BR_README_PATH);
    expect(normalize(brReadme)).toContain("business-model.md:147");
    expect(missingBm3Elements(brReadme)).toEqual([]);
  });

  it("keeps the Story 29.0 implementation table aligned with the locked rule (five named elements)", () => {
    const storyDoc = readRepoFile(STORY_29_0_IMP_PATH);
    for (const element of BM3_ELEMENTS) {
      expect(storyDoc).toContain(`| ${element.name}`);
    }
    expect(missingBm3Elements(storyDoc)).toEqual([]);
  });

  it("keeps the ruling epic's gate wording anchored to the locked BM-3 elements", () => {
    const epicDoc = readRepoFile(EPIC_29_PATH);
    const normalized = normalize(epicDoc);
    expect(normalized).toContain("bm-3");
    expect(normalized).toContain("business-model.md");
    expect(normalized).toContain(":147");
    expect(missingEpicAnchors(epicDoc)).toEqual([]);
  });

  it("fails when the locked BM-3 wording drifts", () => {
    const drifted = bm3Line.replace("not a paid wall", "is a paid wall");
    expect(drifted).not.toBe(bm3Line);
    expect(missingBm3Elements(drifted).join("\n")).toContain("Not a wall");
  });

  it("fails when the BR pack's gate wording drifts", () => {
    const brReadme = readRepoFile(BR_README_PATH);
    const drifted = brReadme.replace(
      /L2's prohibition on phase and progression walls is \*\*unchanged\*\*/,
      "L2's prohibition on phase and progression walls is relaxed",
    );
    expect(drifted).not.toBe(brReadme);
    expect(missingBm3Elements(drifted).join("\n")).toContain("L2 unchanged");
  });
});
