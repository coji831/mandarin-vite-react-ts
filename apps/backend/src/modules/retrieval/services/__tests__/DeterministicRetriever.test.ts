/**
 * @file apps/backend/src/modules/retrieval/services/__tests__/DeterministicRetriever.test.ts
 * @description Conformance test: DeterministicRetriever satisfies the Retriever
 * seam (Epic 42 AC1) and returns the empty "none" result when nothing matches.
 */
import { describe, expect, it } from "vitest";
import { DeterministicRetriever, type Retriever, type RetrievalQuery } from "../../index.js";
import { InMemoryWordContentSource } from "./InMemoryWordContentSource.js";

const query: RetrievalQuery = {
  text: "我",
  kind: "any",
  scope: { hskLevel: 1, grammarPhase: 2 },
  limit: 5,
};

describe("DeterministicRetriever conformance", () => {
  it("satisfies the Retriever interface at the type level", () => {
    const retriever: Retriever = new DeterministicRetriever(new InMemoryWordContentSource([]));
    expect(typeof retriever.retrieve).toBe("function");
  });

  it("returns an empty result with confidence none when no content matches", async () => {
    const retriever: Retriever = new DeterministicRetriever(new InMemoryWordContentSource([]));
    const result = await retriever.retrieve(query);
    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
  });

  it("returns the empty result for an empty query text", async () => {
    const retriever = new DeterministicRetriever(new InMemoryWordContentSource([]));
    const result = await retriever.retrieve({ text: "", kind: "any", scope: {}, limit: 5 });
    expect(result).toEqual({ hits: [], confidence: "none", candidates: [] });
  });
});
