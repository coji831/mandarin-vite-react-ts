/**
 * @file apps/backend/src/modules/assistant/__tests__/guardian.test.ts
 * @description Unit tests for the Epic 44 Content-Guardian rule set (Story 44-02). The existence checks are injected
 *   fakes, so no database is touched and no clock is read. Covers each rejection code (vocab_not_studied,
 *   content_id_missing, grammar_constraint), sanitize-not-reject, the `sanitized: true` flag, the studied-key
 *   whitelist projection, the explicit empty v1 constraint list, and a grep that `sanitized: true` is set only by the
 *   Guardian.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { GeneratedContentCandidate } from "@mandarin/shared-types";
import {
  ContentGuardian,
  sanitizeText,
  V1_GRAMMAR_CONSTRAINTS,
  wordIdsFromStudiedKeys,
  createGuardianContext,
  hanCharactersOf,
  type GuardianContext,
} from "../types/guardian.js";

function context(overrides: Partial<GuardianContext> = {}): GuardianContext {
  return {
    studiedWordIds: new Set(["w-1", "w-2"]),
    studiedGlyphs: vi.fn(async () => new Set(["你", "好", "把"]) as ReadonlySet<string>),
    wordExists: vi.fn(async (contentId: string) =>
      ["w-1", "w-2", "w-unstudied"].includes(contentId),
    ),
    grammarPatternExists: vi.fn(async (contentId: string) => contentId === "gr_0001"),
    grammarConstraints: [],
    ...overrides,
  };
}

function candidate(items: GeneratedContentCandidate["items"]): GeneratedContentCandidate {
  return { contentId: "gen-1", items };
}

const cleanWord = { kind: "word" as const, contentId: "w-1", text: "你好" };
const cleanGrammar = { kind: "grammar" as const, contentId: "gr_0001", text: "把 construction" };

describe("ContentGuardian (Story 44-02)", () => {
  const guardian = new ContentGuardian();

  it("accepts a candidate whose words are studied and exist and whose grammar pattern exists", async () => {
    const verdict = await guardian.check(candidate([cleanWord, cleanGrammar]), context());

    expect(verdict.ok).toBe(true);
    expect(verdict.violations).toEqual([]);
    expect(verdict.sanitized).toEqual({
      contentId: "gen-1",
      items: [cleanWord, cleanGrammar],
      sanitized: true,
    });
  });

  it("rejects a word that exists but is not in the studied set with vocab_not_studied", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-unstudied", text: "x" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "vocab_not_studied", contentId: "w-unstudied" }),
    ]);
  });

  it("rejects a word whose content_id does not exist with content_id_missing and does not report it as unstudied", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-ghost", text: "x" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "content_id_missing", contentId: "w-ghost" }),
    ]);
  });

  it("rejects a grammar pattern whose content_id does not exist with content_id_missing", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "grammar", contentId: "gr_9999", text: "x" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "content_id_missing", contentId: "gr_9999" }),
    ]);
  });

  it("rejects an empty content_id as content_id_missing without calling the existence checks", async () => {
    const ctx = context();
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "  ", text: "x" }]),
      ctx,
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([expect.objectContaining({ code: "content_id_missing" })]);
    expect(ctx.wordExists).not.toHaveBeenCalled();
  });

  it("rejects item text that uses a character outside the studied set with text_not_studied", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-1", text: "你好猫" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({
        code: "text_not_studied",
        contentId: "w-1",
        message: expect.stringContaining("猫"),
      }),
    ]);
  });

  it("rejects out-of-set text on a grammar item too", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "grammar", contentId: "gr_0001", text: "把猫" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations.map((violation) => violation.code)).toEqual(["text_not_studied"]);
  });

  it("checks the sanitized text, so markup cannot hide an unstudied character", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-1", text: "你<b>猫</b>" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations.map((violation) => violation.code)).toContain("text_not_studied");
  });

  it("does not check Latin letters, digits or punctuation, and reads no glyphs for such text", async () => {
    const ctx = context();
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-1", text: "Hello, 123!" }]),
      ctx,
    );

    expect(verdict.ok).toBe(true);
    expect(ctx.studiedGlyphs).not.toHaveBeenCalled();
  });

  it("accepts text whose every Han character is in the studied set", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-1", text: "你好，你好！" }]),
      context(),
    );

    expect(verdict.ok).toBe(true);
  });

  it("rejects a grammar pattern that a constraint forbids with grammar_constraint", async () => {
    const verdict = await guardian.check(
      candidate([cleanGrammar]),
      context({
        grammarConstraints: [{ id: "no-ba-construction", forbiddenContentId: "gr_0001" }],
      }),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({
        code: "grammar_constraint",
        contentId: "gr_0001",
        message: expect.stringContaining("no-ba-construction"),
      }),
    ]);
  });

  it("does not reject a grammar pattern that no constraint forbids", async () => {
    const verdict = await guardian.check(
      candidate([cleanGrammar]),
      context({ grammarConstraints: [{ id: "other", forbiddenContentId: "gr_0002" }] }),
    );

    expect(verdict.ok).toBe(true);
  });

  it("uses an explicit empty v1 constraint list, so no grammar pattern is forbidden by default", async () => {
    expect(V1_GRAMMAR_CONSTRAINTS).toEqual([]);

    const verdict = await guardian.check(
      candidate([cleanGrammar]),
      context({ grammarConstraints: V1_GRAMMAR_CONSTRAINTS }),
    );

    expect(verdict.ok).toBe(true);
    expect(verdict.violations).toEqual([]);
  });

  it("sanitizes unsafe text, records unsafe_text_sanitized, and never rejects", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-1", text: "<b>你好</b>\u200b\u0007" }]),
      context(),
    );

    expect(verdict.ok).toBe(true);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "unsafe_text_sanitized", contentId: "w-1" }),
    ]);
    expect(verdict.sanitized.items).toEqual([{ kind: "word", contentId: "w-1", text: "你好" }]);
    expect(verdict.sanitized.sanitized).toBe(true);
  });

  it("keeps ok false when a rejection and a sanitize both occur, so sanitize never masks a rejection", async () => {
    const verdict = await guardian.check(
      candidate([{ kind: "word", contentId: "w-unstudied", text: "<i>x</i>" }]),
      context(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations.map((violation) => violation.code)).toEqual([
      "vocab_not_studied",
      "unsafe_text_sanitized",
    ]);
  });

  it("returns sanitized: true on every verdict, including a rejected one, and never sets it on the input", async () => {
    const input = candidate([{ kind: "word", contentId: "w-ghost", text: "x" }]);
    const verdict = await guardian.check(input, context());

    expect(verdict.sanitized.sanitized).toBe(true);
    expect(input).not.toHaveProperty("sanitized");
  });
});

describe("sanitizeText (Story 44-02)", () => {
  it("removes markup tags and control, zero-width and bidi characters, and keeps tab and newline", () => {
    expect(sanitizeText("<p>a</p>\tb\nc\u0000\u200f\u202e\ufeffd\u007f")).toBe("a\tb\ncd");
  });

  it("returns the text unchanged when it is already safe", () => {
    expect(sanitizeText("我爱你 wǒ ài nǐ")).toBe("我爱你 wǒ ài nǐ");
  });
});

describe("wordIdsFromStudiedKeys (Story 44-02)", () => {
  it("returns only the word keys with the prefix stripped, and ignores other item types", () => {
    const keys = new Set(["word:w-1", "character:c-9", "grammar:gr_0001", "word:w-2"]);

    expect(wordIdsFromStudiedKeys(keys)).toEqual(new Set(["w-1", "w-2"]));
  });
});

describe("sanitized flag ownership (Story 44-02)", () => {
  it("sets sanitized: true only in the Guardian source file, never in any other backend or shared source", () => {
    const sharedTypesSrc = join(
      import.meta.dirname,
      "..",
      "..",
      "..",
      "..",
      "..",
      "..",
      "packages",
      "shared-types",
      "src",
    );
    const roots = [join(import.meta.dirname, "..", "..", "..", "..", "src"), sharedTypesSrc];
    const guardianFile = join(import.meta.dirname, "..", "types", "guardian.ts");
    // The shape declaration names the literal type `sanitized: true`. A type declaration sets no value, so it is not
    // a setter; the Guardian remains the only code that produces the flag.
    const sharedContentShapeFile = join(sharedTypesSrc, "assistant-content.ts");
    const offenders: string[] = [];

    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) {
          if (entry !== "__tests__" && entry !== "node_modules") walk(path);
          continue;
        }
        if (
          !path.endsWith(".ts") ||
          path.endsWith(".test.ts") ||
          path === guardianFile ||
          path === sharedContentShapeFile
        )
          continue;
        if (/sanitized:\s*true/.test(readFileSync(path, "utf8"))) offenders.push(path);
      }
    };
    for (const root of roots) walk(root);

    expect(offenders).toEqual([]);
  });
});

describe("studied glyph whitelist (Story 46-10)", () => {
  it("derives the glyphs from the simplified form of the studied words only", async () => {
    const findWordsByIds = vi.fn(async () => [{ simplified: "你好" }, { simplified: null }]);
    const ctx = createGuardianContext({
      studiedKeys: new Set(["word:w-1", "word:w-2", "grammar:gr_0001"]),
      words: { findWordById: async () => ({}), findWordsByIds },
      grammar: { findPatternById: async () => ({}) },
    });

    expect([...(await ctx.studiedGlyphs())].sort()).toEqual(["你", "好"]);
    expect(findWordsByIds).toHaveBeenCalledWith(["w-1", "w-2"]);
  });

  it("loads the glyphs once per context however many items are checked", async () => {
    const findWordsByIds = vi.fn(async () => [{ simplified: "你好" }]);
    const ctx = createGuardianContext({
      studiedKeys: new Set(["word:w-1"]),
      words: { findWordById: async () => ({}), findWordsByIds },
      grammar: { findPatternById: async () => ({}) },
    });

    await new ContentGuardian().check(
      {
        contentId: "gen-1",
        items: [
          { kind: "word", contentId: "w-1", text: "你" },
          { kind: "word", contentId: "w-1", text: "好" },
        ],
      },
      ctx,
    );

    expect(findWordsByIds).toHaveBeenCalledTimes(1);
  });

  it("lists each distinct Han character once", () => {
    expect(hanCharactersOf("你好 hello 你!")).toEqual(["你", "好"]);
  });
});
