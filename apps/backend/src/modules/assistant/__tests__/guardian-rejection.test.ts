/**
 * @file apps/backend/src/modules/assistant/__tests__/guardian-rejection.test.ts
 * @description Integration-style test for the Epic 44 Content-Guardian (Story 44-02, AC1 partial). The content
 *   repositories are fakes shaped like the retrieval `WordContentRepository` and `GrammarContentRepository`, and the
 *   studied set is the `getStudiedSet`-style key set, so the test runs the real `createGuardianContext` wiring and the
 *   real rule set with no database. It proves the Guardian rejects out-of-whitelist vocabulary and a non-existent
 *   content_id, and that sanitize runs on generated text without rejecting.
 */
import { describe, expect, it } from "vitest";
import type { GeneratedContentCandidate } from "@mandarin/shared-types";
import { ContentGuardian, createGuardianContext } from "../types/guardian.js";

/** Word rows the fake word store holds (the `Word.id` values that exist in content). */
const WORD_ROWS = new Map<string, { id: string; simplified: string }>([
  ["w-hello", { id: "w-hello", simplified: "你好" }],
  ["w-love", { id: "w-love", simplified: "爱" }],
  ["w-unseen", { id: "w-unseen", simplified: "猫" }],
]);

/** Grammar rows the fake grammar store holds. */
const GRAMMAR_ROWS = new Map<string, { content_id: string; name: string }>([
  ["gr_0001", { content_id: "gr_0001", name: "把 (bǎ) disposal construction" }],
]);

function fakeWordRepository() {
  return {
    findWordById: async (id: string) => WORD_ROWS.get(id) ?? null,
    findWordsByIds: async (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const row = WORD_ROWS.get(id);
        return row === undefined ? [] : [{ simplified: row.simplified }];
      }),
  };
}

function fakeGrammarRepository() {
  return {
    findPatternById: async (contentId: string) => GRAMMAR_ROWS.get(contentId) ?? null,
  };
}

/** The learner has studied `w-hello` and `w-love` (a `word:` key) and a character (not vocabulary). */
const STUDIED_KEYS: ReadonlySet<string> = new Set(["word:w-hello", "word:w-love", "character:c-9"]);

function guardContext() {
  return createGuardianContext({
    studiedKeys: STUDIED_KEYS,
    words: fakeWordRepository(),
    grammar: fakeGrammarRepository(),
  });
}

describe("Content-Guardian rejection with fake repositories (Story 44-02, AC1)", () => {
  const guardian = new ContentGuardian();

  it("passes a candidate made only of studied, existing words and an existing grammar pattern", async () => {
    const candidate: GeneratedContentCandidate = {
      contentId: "gen-100",
      items: [
        { kind: "word", contentId: "w-hello", text: "你好" },
        { kind: "word", contentId: "w-love", text: "爱" },
        { kind: "grammar", contentId: "gr_0001", text: "你好" },
      ],
    };

    const verdict = await guardian.check(candidate, guardContext());

    expect(verdict.ok).toBe(true);
    expect(verdict.violations).toEqual([]);
    expect(verdict.sanitized.sanitized).toBe(true);
  });

  it("rejects an out-of-whitelist word that exists in content but is not in the studied set", async () => {
    const verdict = await guardian.check(
      {
        contentId: "gen-101",
        items: [{ kind: "word", contentId: "w-unseen", text: "猫" }],
      },
      guardContext(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations.map((violation) => violation.code)).toEqual([
      "vocab_not_studied",
      "text_not_studied",
    ]);
  });

  it("rejects a word content_id that does not exist in the content store", async () => {
    const verdict = await guardian.check(
      {
        contentId: "gen-102",
        items: [{ kind: "word", contentId: "w-invented", text: "你好" }],
      },
      guardContext(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "content_id_missing", contentId: "w-invented" }),
    ]);
  });

  it("rejects a grammar content_id that does not exist in the grammar store", async () => {
    const verdict = await guardian.check(
      {
        contentId: "gen-103",
        items: [{ kind: "grammar", contentId: "gr_9999", text: "x" }],
      },
      guardContext(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "content_id_missing", contentId: "gr_9999" }),
    ]);
  });

  it("sanitizes generated text in an accepted candidate and does not reject it", async () => {
    const verdict = await guardian.check(
      {
        contentId: "gen-104",
        items: [{ kind: "word", contentId: "w-hello", text: "<script>你好</script>\u200b" }],
      },
      guardContext(),
    );

    expect(verdict.ok).toBe(true);
    expect(verdict.violations).toEqual([
      expect.objectContaining({ code: "unsafe_text_sanitized", contentId: "w-hello" }),
    ]);
    expect(verdict.sanitized).toEqual({
      contentId: "gen-104",
      items: [{ kind: "word", contentId: "w-hello", text: "你好" }],
      sanitized: true,
    });
  });

  it("does not treat a studied character key as vocabulary, so a character id is rejected as missing", async () => {
    const verdict = await guardian.check(
      {
        contentId: "gen-105",
        items: [{ kind: "word", contentId: "c-9", text: "x" }],
      },
      guardContext(),
    );

    expect(verdict.ok).toBe(false);
    expect(verdict.violations.map((violation) => violation.code)).toEqual(["content_id_missing"]);
  });
});
