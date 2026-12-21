/**
 * @file apps/backend/src/modules/assistant/types/guardian.ts
 * @description Content-Guardian rule set for Epic 44 (Story 44-02). Every generated item is checked here before a
 *   learner sees it. The check is a pure rule evaluation with no model call, no quota and no clock: the only I/O is
 *   the two existence checks the caller injects through `GuardianContext`, so no Prisma client is imported here.
 *   `ok` is false only for `vocab_not_studied`, `text_not_studied`, `content_id_missing` and `grammar_constraint`. `unsafe_text_sanitized`
 *   is recorded and never rejects. `sanitized: true` is set only by `ContentGuardian.check`.
 */

import type {
  GeneratedContent,
  GeneratedContentCandidate,
  GeneratedItem,
} from "@mandarin/shared-types";

/** The prefix that marks a studied-set key as a vocabulary word (`${itemType}:${itemId}`, D1). */
const WORD_KEY_PREFIX = "word:";

/** The violation codes the Guardian can record. */
export type GuardianViolationCode =
  | "vocab_not_studied"
  | "text_not_studied"
  | "content_id_missing"
  | "grammar_constraint"
  | "unsafe_text_sanitized";

/** Violation codes that reject a candidate (`ok` is false). `unsafe_text_sanitized` is not in this set. */
const BLOCKING_VIOLATION_CODES: ReadonlySet<GuardianViolationCode> = new Set<GuardianViolationCode>(
  ["vocab_not_studied", "text_not_studied", "content_id_missing", "grammar_constraint"],
);

/** A Han (CJK ideograph) character. Latin letters, digits, punctuation and whitespace are not vocabulary. */
const HAN_CHARACTER = /\p{Script=Han}/u;

/** The distinct Han characters of a text, in order of first appearance. */
export function hanCharactersOf(text: string): string[] {
  const seen = new Set<string>();
  for (const character of text) {
    if (HAN_CHARACTER.test(character)) {
      seen.add(character);
    }
  }
  return [...seen];
}

/** One recorded violation. `contentId` names the item that caused it when the violation is per item. */
export interface GuardianViolation {
  code: GuardianViolationCode;
  contentId?: string;
  message: string;
}

/**
 * A grammar constraint: a pattern a candidate must not use. The v1 constraint source is not defined (Epic 44
 * open question), so the v1 list is empty (`V1_GRAMMAR_CONSTRAINTS`).
 */
export interface GrammarConstraint {
  /** Stable identifier of the constraint, named in the violation message. */
  id: string;
  /** The `GrammarPattern.content_id` this constraint forbids. */
  forbiddenContentId: string;
}

/**
 * The inputs the rule set needs. `studiedWordIds` is the vocabulary whitelist (word ids only). The two existence
 * checks read the content store; they resolve `true` when the `content_id` names an existing row.
 */
export interface GuardianContext {
  studiedWordIds: ReadonlySet<string>;
  /**
   * Every Han character that appears in the `simplified` form of a studied word. An item's text may use only these
   * characters. Resolved on demand and at most once per context, so a candidate with no Han text costs no read.
   */
  studiedGlyphs(): Promise<ReadonlySet<string>>;
  wordExists(contentId: string): Promise<boolean>;
  grammarPatternExists(contentId: string): Promise<boolean>;
  grammarConstraints: readonly GrammarConstraint[];
}

/**
 * The Guardian's result. `sanitized` is always produced with `sanitized: true`, even when `ok` is false, so a caller
 * that needs the cleaned text can read it; a caller must check `ok` before it shows the content.
 */
export interface GuardianVerdict {
  ok: boolean;
  violations: GuardianViolation[];
  sanitized: GeneratedContent;
}

/**
 * The v1 grammar constraint list. It is empty because the owner has not defined a constraint source (Epic 44 open
 * question, D-grammar). An empty list means no grammar pattern is forbidden; `grammarPatternExists` still applies.
 */
export const V1_GRAMMAR_CONSTRAINTS: readonly GrammarConstraint[] = [];

/** Characters removed by sanitize: ASCII controls except tab and newline, DEL, and zero-width or bidi controls. */
function isUnsafeCharacter(code: number): boolean {
  if (code < 0x20) {
    return code !== 0x09 && code !== 0x0a;
  }
  if (code === 0x7f) {
    return true;
  }
  return (
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069) ||
    code === 0xfeff
  );
}

/** Deterministic sanitize of one text: removes markup tags and unsafe characters. Never throws. */
export function sanitizeText(text: string): string {
  const withoutTags = text.replace(/<[^>]*>/g, "");
  let cleaned = "";
  for (let index = 0; index < withoutTags.length; index += 1) {
    const code = withoutTags.charCodeAt(index);
    if (!isUnsafeCharacter(code)) {
      cleaned += withoutTags.charAt(index);
    }
  }
  return cleaned;
}

/**
 * The vocabulary whitelist from a studied set. The studied set holds `${itemType}:${itemId}` keys; only the `word:`
 * keys are vocabulary, so only those are returned, with the prefix stripped to the `Word.id`.
 */
export function wordIdsFromStudiedKeys(studiedKeys: ReadonlySet<string>): ReadonlySet<string> {
  const wordIds = new Set<string>();
  for (const key of studiedKeys) {
    if (key.startsWith(WORD_KEY_PREFIX)) {
      wordIds.add(key.slice(WORD_KEY_PREFIX.length));
    }
  }
  return wordIds;
}

/** Inputs to `createGuardianContext`. The retrieval repositories satisfy the source shapes structurally. */
export interface GuardianContextInput {
  studiedKeys: ReadonlySet<string>;
  words: {
    findWordById(id: string): Promise<unknown>;
    /** The `simplified` form of each requested word that exists; an unknown id contributes no row. */
    findWordsByIds(ids: readonly string[]): Promise<Array<{ simplified: string | null }>>;
  };
  grammar: { findPatternById(contentId: string): Promise<unknown> };
  grammarConstraints?: readonly GrammarConstraint[];
}

/**
 * Builds the `GuardianContext` from the studied set and the content repositories. A repository row that is `null` or
 * `undefined` means the id does not exist. The grammar constraint list defaults to the explicit v1 empty list.
 */
export function createGuardianContext(input: GuardianContextInput): GuardianContext {
  const studiedWordIds = wordIdsFromStudiedKeys(input.studiedKeys);
  let glyphs: Promise<ReadonlySet<string>> | null = null;
  return {
    studiedWordIds,
    studiedGlyphs: () => {
      glyphs ??= input.words.findWordsByIds([...studiedWordIds]).then((rows) => {
        const studied = new Set<string>();
        for (const row of rows) {
          for (const character of hanCharactersOf(row.simplified ?? "")) {
            studied.add(character);
          }
        }
        return studied;
      });
      return glyphs;
    },
    wordExists: async (contentId) => {
      const row = await input.words.findWordById(contentId);
      return row !== null && row !== undefined;
    },
    grammarPatternExists: async (contentId) => {
      const row = await input.grammar.findPatternById(contentId);
      return row !== null && row !== undefined;
    },
    grammarConstraints: input.grammarConstraints ?? V1_GRAMMAR_CONSTRAINTS,
  };
}

/** The Content-Guardian. A stateless rule evaluator; construct once and reuse. */
export class ContentGuardian {
  /**
   * Checks a candidate against the rule set and sanitizes its text. Rejection codes set `ok` to false; sanitize adds
   * `unsafe_text_sanitized` and never changes `ok`. The returned `sanitized` set has `sanitized: true`.
   */
  async check(
    candidate: GeneratedContentCandidate,
    ctx: GuardianContext,
  ): Promise<GuardianVerdict> {
    const violations: GuardianViolation[] = [];
    const items: GeneratedItem[] = [];

    for (const item of candidate.items) {
      violations.push(...(await this.checkItem(item, ctx)));

      const cleanedText = sanitizeText(item.text);
      violations.push(...(await this.checkText(item, cleanedText, ctx)));
      if (cleanedText !== item.text) {
        violations.push({
          code: "unsafe_text_sanitized",
          contentId: item.contentId,
          message: `Item text for ${item.contentId} was sanitized`,
        });
      }
      items.push({ kind: item.kind, contentId: item.contentId, text: cleanedText });
    }

    const ok = !violations.some((violation) => BLOCKING_VIOLATION_CODES.has(violation.code));
    return {
      ok,
      violations,
      sanitized: { contentId: candidate.contentId, items, sanitized: true },
    };
  }

  /**
   * The item text may use only Han characters found in a studied word. The check reads the sanitized text, so markup
   * and zero-width characters cannot hide or fake a character. Text with no Han character is not checked.
   */
  private async checkText(
    item: GeneratedItem,
    cleanedText: string,
    ctx: GuardianContext,
  ): Promise<GuardianViolation[]> {
    const characters = hanCharactersOf(cleanedText);
    if (characters.length === 0) {
      return [];
    }
    const studied = await ctx.studiedGlyphs();
    const outside = characters.filter((character) => !studied.has(character));
    if (outside.length === 0) {
      return [];
    }
    return [
      {
        code: "text_not_studied",
        contentId: item.contentId,
        message: `Item text for ${item.contentId} uses characters outside the studied set: ${outside.join("")}`,
      },
    ];
  }

  /** The rejection rules for one item. An empty `contentId` is a missing id and is never sent to the store. */
  private async checkItem(item: GeneratedItem, ctx: GuardianContext): Promise<GuardianViolation[]> {
    if (item.contentId.trim() === "") {
      return [
        {
          code: "content_id_missing",
          contentId: item.contentId,
          message: "Item has an empty content_id",
        },
      ];
    }

    if (item.kind === "word") {
      if (!(await ctx.wordExists(item.contentId))) {
        return [
          {
            code: "content_id_missing",
            contentId: item.contentId,
            message: `Word ${item.contentId} does not exist`,
          },
        ];
      }
      if (!ctx.studiedWordIds.has(item.contentId)) {
        return [
          {
            code: "vocab_not_studied",
            contentId: item.contentId,
            message: `Word ${item.contentId} is not in the learner's studied set`,
          },
        ];
      }
      return [];
    }

    if (!(await ctx.grammarPatternExists(item.contentId))) {
      return [
        {
          code: "content_id_missing",
          contentId: item.contentId,
          message: `Grammar pattern ${item.contentId} does not exist`,
        },
      ];
    }
    const violated = ctx.grammarConstraints.find(
      (constraint) => constraint.forbiddenContentId === item.contentId,
    );
    if (violated !== undefined) {
      return [
        {
          code: "grammar_constraint",
          contentId: item.contentId,
          message: `Grammar pattern ${item.contentId} is forbidden by constraint ${violated.id}`,
        },
      ];
    }
    return [];
  }
}
