/**
 * @file packages/shared-types/src/assistant-content.ts
 * @description Epic 44 generated-content shapes (Story 44-02). A generated item is a vocabulary word or a grammar
 *   pattern, identified by its `contentId`. `GeneratedContent` is the set a learner may see; only the Content-Guardian
 *   (`ContentGuardian.check`, backend-only) may mark it as sanitized.
 */

/** The content kinds a generated item can reference. */
export type GeneratedItemKind = "word" | "grammar";

/** One generated item. `contentId` is `Word.id` for `word` and `GrammarPattern.content_id` for `grammar`. */
export interface GeneratedItem {
  kind: GeneratedItemKind;
  contentId: string;
  text: string;
}

/** A generated set as the model produces it, before the Guardian has checked it. Carries no `sanitized` flag. */
export interface GeneratedContentCandidate {
  contentId: string;
  items: GeneratedItem[];
}

/** A generated set the Guardian has sanitized. Only `ContentGuardian` sets the flag. */
export interface GeneratedContent extends GeneratedContentCandidate {
  sanitized: boolean;
}
