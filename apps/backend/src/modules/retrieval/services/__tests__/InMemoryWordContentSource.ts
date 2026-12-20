/**
 * @file apps/backend/src/modules/retrieval/services/__tests__/InMemoryWordContentSource.ts
 * @description In-memory `RetrievalContentSource` for retriever tests (Epic 42 / Story 42-2).
 * Records every lookup so tests can prove which tier was consulted.
 */
import type { RetrievalContentSource, RetrievalWordCandidate } from "../../types/index.js";

export type LookupKind = "id" | "glyph" | "pinyin" | "all";

export class InMemoryWordContentSource implements RetrievalContentSource {
  readonly lookups: LookupKind[] = [];

  constructor(private readonly words: readonly RetrievalWordCandidate[]) {}

  async findWordById(id: string): Promise<RetrievalWordCandidate | null> {
    this.lookups.push("id");
    return this.words.find((word) => word.contentId === id) ?? null;
  }

  async findWordsByGlyph(glyph: string): Promise<RetrievalWordCandidate[]> {
    this.lookups.push("glyph");
    return this.sorted((word) => word.simplified === glyph);
  }

  async findWordsByPinyin(pinyin: string): Promise<RetrievalWordCandidate[]> {
    this.lookups.push("pinyin");
    return this.sorted((word) => word.pinyin === pinyin);
  }

  async findAllWords(): Promise<RetrievalWordCandidate[]> {
    this.lookups.push("all");
    return this.sorted(() => true);
  }

  private sorted(predicate: (word: RetrievalWordCandidate) => boolean): RetrievalWordCandidate[] {
    return this.words
      .filter(predicate)
      .slice()
      .sort((a, b) => (a.contentId < b.contentId ? -1 : a.contentId > b.contentId ? 1 : 0));
  }
}
