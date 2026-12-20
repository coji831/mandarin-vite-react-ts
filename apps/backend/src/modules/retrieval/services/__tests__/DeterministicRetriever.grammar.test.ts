/**
 * @file apps/backend/src/modules/retrieval/services/__tests__/DeterministicRetriever.grammar.test.ts
 * @description Grammar kind for DeterministicRetriever (Epic 42, grammar source): content_id,
 *   fuzzy and BM25 tiers over name and structure, grammarPhase scope, and the no-source branch.
 */
import { describe, expect, it } from "vitest";
import { DeterministicRetriever, type RetrievalQuery } from "../../index.js";
import type {
  RetrievalGrammarCandidate,
  RetrievalGrammarContentSource,
  RetrievalWordCandidate,
} from "../../types/index.js";
import { InMemoryWordContentSource } from "./InMemoryWordContentSource.js";

const PATTERNS: RetrievalGrammarCandidate[] = [
  {
    contentId: "gr_0001",
    name: "把 (bǎ) disposal construction",
    structure: "Subj + 把 + Obj + Verb + Complement",
    phase: 2,
  },
  {
    contentId: "gr_0002",
    name: "了 (le) completion particle",
    structure: "Verb + 了 + Object",
    phase: 2,
  },
  {
    contentId: "gr_0009",
    name: "被 (bèi) passive marker",
    structure: "Subj + 被 + Agent + Verb",
    phase: 3,
  },
];

const WORDS: RetrievalWordCandidate[] = [
  { contentId: "w_00001", simplified: "我", pinyin: "wǒ", hskLevels: [1] },
];

class InMemoryGrammarContentSource implements RetrievalGrammarContentSource {
  byIdLookups: string[] = [];
  listCalls = 0;

  constructor(private readonly patterns: RetrievalGrammarCandidate[]) {}

  async findPatternById(contentId: string): Promise<RetrievalGrammarCandidate | null> {
    this.byIdLookups.push(contentId);
    return this.patterns.find((pattern) => pattern.contentId === contentId) ?? null;
  }

  async findAllPatterns(): Promise<RetrievalGrammarCandidate[]> {
    this.listCalls += 1;
    return [...this.patterns];
  }
}

function grammarQuery(text: string, overrides: Partial<RetrievalQuery> = {}): RetrievalQuery {
  return { text, kind: "grammar", scope: {}, limit: 5, ...overrides };
}

describe("DeterministicRetriever grammar kind", () => {
  it("resolves a content_id hit as a high-confidence grammar hit and stops before the fuzzy tier", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("gr_0001"));

    expect(result).toEqual({
      hits: [{ contentId: "gr_0001", kind: "grammar", score: 1, matchedBy: "content_id" }],
      confidence: "high",
      candidates: [],
    });
    expect(source.byIdLookups).toEqual(["gr_0001"]);
    expect(source.listCalls).toBe(0);
  });

  it("returns a fuzzy match on the pattern name as a high-confidence hit when it is close enough", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("把 (bǎ) disposal constructon"));

    expect(result.confidence).toBe("high");
    expect(result.hits[0]).toMatchObject({
      contentId: "gr_0001",
      kind: "grammar",
      matchedBy: "fuzzy_nfkc",
    });
  });

  it("returns a fuzzy match as a low-confidence candidate when it is only a weak match", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("bei passive agent"));

    expect(result.hits).toEqual([]);
    expect(result.confidence).toBe("low");
    expect(result.candidates[0]).toMatchObject({ contentId: "gr_0009", kind: "grammar" });
  });

  it("falls back to BM25 over name and structure when no fuzzy match reaches the floor", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("particle completion"));

    const ids = [...result.hits, ...result.candidates].map((hit) => hit.contentId);
    expect(ids).toContain("gr_0002");
    expect(result.candidates.every((hit) => hit.matchedBy === "bm25")).toBe(true);
    expect(result.confidence).toBe("low");
  });

  it("returns none when no pattern matches on any tier", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("zzzzzzzzzz"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
  });

  it("ranks an out-of-phase pattern lower but never removes it", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const retriever = new DeterministicRetriever(new InMemoryWordContentSource(WORDS), source);

    const inScope = await retriever.retrieve(
      grammarQuery("gr_0009", { scope: { grammarPhase: 3 } }),
    );
    const outOfScope = await retriever.retrieve(
      grammarQuery("gr_0009", { scope: { grammarPhase: 2 } }),
    );

    expect(inScope.hits[0]).toMatchObject({ contentId: "gr_0009", score: 1 });
    expect(outOfScope.hits).toEqual([
      { contentId: "gr_0009", kind: "grammar", score: 0.5, matchedBy: "content_id" },
    ]);
    expect(outOfScope.confidence).toBe("high");
  });

  it("ignores hskLevel for grammar scope", async () => {
    const source = new InMemoryGrammarContentSource(PATTERNS);
    const result = await new DeterministicRetriever(
      new InMemoryWordContentSource(WORDS),
      source,
    ).retrieve(grammarQuery("gr_0002", { scope: { hskLevel: 6, grammarPhase: 2 } }));

    expect(result.hits[0]).toMatchObject({ contentId: "gr_0002", score: 1 });
  });

  it("returns none without a grammar source, so a grammar query cannot reach the word tiers", async () => {
    const words = new InMemoryWordContentSource(WORDS);
    const result = await new DeterministicRetriever(words).retrieve(grammarQuery("w_00001"));

    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
    expect(words.lookups).toEqual([]);
  });
});
