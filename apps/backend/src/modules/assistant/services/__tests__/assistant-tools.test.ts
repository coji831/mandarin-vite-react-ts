/**
 * @file apps/backend/src/modules/assistant/services/__tests__/assistant-tools.test.ts
 * @description Unit tests for the closed read-only tool registry (Epic 43 / Story 43-05, AC3). A spy
 *   `Retriever` is the only dependency, so each test can prove a call routed to it and nowhere else. Covers
 *   the registry listing, the write-verb guard, routing under the server-side `PhaseScope`, strict argument
 *   validation, unknown-name refusal, and the retrieval paths (hits, low confidence, retriever failure).
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  ASSISTANT_TOOL_NAMES,
  AssistantToolRunner,
  assistantToolDefinitions,
  isRegisteredAssistantTool,
} from "../assistant-tools.js";
import type { AssistantToolCall, AssistantToolContext } from "../../types/tools.js";
import type { Retriever, RetrievalQuery, RetrievalResult } from "../../../retrieval/index.js";

/** Write-operation verbs. No registered tool name may contain one. */
const WRITE_VERB =
  /(create|update|upsert|delete|remove|write|insert|set|save|patch|put|post|exec|execute|query|sql|drop|truncate|mutate|modify)/i;

/** Spy retriever. Its only public method is `retrieve`; every call is recorded. */
class SpyRetriever implements Retriever {
  readonly queries: RetrievalQuery[] = [];
  result: RetrievalResult = { hits: [], confidence: "none", candidates: [] };
  failure: Error | undefined;

  async retrieve(query: RetrievalQuery): Promise<RetrievalResult> {
    this.queries.push(query);
    if (this.failure !== undefined) throw this.failure;
    return this.result;
  }
}

const CONTEXT: AssistantToolContext = { scope: { hskLevel: 2, grammarPhase: 1 } };

function call(name: string, args: unknown, callId = "call-1"): AssistantToolCall {
  return { callId, name, arguments: args };
}

describe("assistant tool registry", () => {
  it("lists exactly the registered read-only tools", () => {
    expect([...ASSISTANT_TOOL_NAMES]).toEqual(["search_content"]);
    expect(assistantToolDefinitions().map((tool) => tool.name)).toEqual([...ASSISTANT_TOOL_NAMES]);
  });

  it("contains no tool name that matches a write verb", () => {
    for (const name of ASSISTANT_TOOL_NAMES) {
      expect(name).not.toMatch(WRITE_VERB);
    }
  });

  it("exposes no write method on the runner", () => {
    const methods = Object.getOwnPropertyNames(AssistantToolRunner.prototype);
    for (const method of methods) {
      expect(method).not.toMatch(WRITE_VERB);
    }
  });

  it("recognises only own registry keys, never prototype names", () => {
    expect(isRegisteredAssistantTool("search_content")).toBe(true);
    for (const name of [
      "constructor",
      "toString",
      "__proto__",
      "hasOwnProperty",
      "delete_progress",
    ]) {
      expect(isRegisteredAssistantTool(name)).toBe(false);
    }
  });
});

describe("AssistantToolRunner", () => {
  let retriever: SpyRetriever;
  let runner: AssistantToolRunner;

  beforeEach(() => {
    retriever = new SpyRetriever();
    runner = new AssistantToolRunner(retriever);
  });

  it("routes a valid search_content call to the Retriever under the server-side scope", async () => {
    retriever.result = {
      hits: [{ contentId: "w_0001", kind: "word", score: 0.9, matchedBy: "glyph" }],
      confidence: "high",
      candidates: [],
    };

    const result = await runner.run(
      call("search_content", { text: "你好", kind: "word", limit: 3 }),
      CONTEXT,
    );

    expect(retriever.queries).toEqual([
      { text: "你好", kind: "word", scope: { hskLevel: 2, grammarPhase: 1 }, limit: 3 },
    ]);
    expect(result).toEqual({
      callId: "call-1",
      name: "search_content",
      status: "hits",
      hits: [{ contentId: "w_0001", kind: "word", score: 0.9, matchedBy: "glyph" }],
    });
  });

  it("applies the default limit when the model omits it", async () => {
    await runner.run(call("search_content", { text: "ba", kind: "any" }), CONTEXT);
    expect(retriever.queries[0]?.limit).toBe(5);
  });

  it("refuses malformed arguments without calling the Retriever", async () => {
    const malformed: unknown[] = [
      undefined,
      "search me",
      [],
      {},
      { text: "", kind: "word" },
      { text: "   ", kind: "word" },
      { text: "x".repeat(2001), kind: "word" },
      { text: "ba", kind: "sql" },
      { text: "ba", kind: "word", limit: 0 },
      { text: "ba", kind: "word", limit: 11 },
      { text: "ba", kind: "word", limit: 2.5 },
      { text: "ba", kind: "word", userId: "other-learner" },
      { text: "ba", kind: "word", sql: "DELETE FROM users" },
      { text: "ba", kind: "word", path: "../../secrets" },
    ];

    for (const args of malformed) {
      const result = await runner.run(call("search_content", args), CONTEXT);
      expect(result).toMatchObject({ status: "refused", reason: "invalid_arguments" });
    }
    expect(retriever.queries).toHaveLength(0);
  });

  it("refuses every name outside the registry without calling the Retriever", async () => {
    const unknown = ["delete_learner_progress", "exec_sql", "constructor", "__proto__", "toString"];

    for (const name of unknown) {
      const result = await runner.run(call(name, { text: "ba", kind: "word" }), CONTEXT);
      expect(result).toEqual({
        callId: "call-1",
        name,
        status: "refused",
        reason: "unknown_tool",
        message: `Failed to run assistant tool ${name}: unknown tool`,
      });
    }
    expect(retriever.queries).toHaveLength(0);
  });

  it("reports a retriever failure as unavailable instead of throwing", async () => {
    retriever.failure = new Error("retriever down");

    const result = await runner.run(call("search_content", { text: "ba", kind: "word" }), CONTEXT);

    expect(result).toEqual({
      callId: "call-1",
      name: "search_content",
      status: "unavailable",
      message: "Failed to retrieve content: answer without retrieved context",
    });
  });

  it("returns the low-confidence path with no candidates on zero retrieval hits", async () => {
    retriever.result = { hits: [], confidence: "none", candidates: [] };

    const result = await runner.run(call("search_content", { text: "zzz", kind: "any" }), CONTEXT);

    expect(result).toEqual({
      callId: "call-1",
      name: "search_content",
      status: "low_confidence",
      candidates: [],
    });
  });

  it("returns the low-confidence path with candidates when confidence is low", async () => {
    retriever.result = {
      hits: [],
      confidence: "low",
      candidates: [{ contentId: "gr_0002", kind: "grammar", score: 0.4, matchedBy: "bm25" }],
    };

    const result = await runner.run(call("search_content", { text: "bǎ", kind: "any" }), CONTEXT);

    expect(result).toMatchObject({
      status: "low_confidence",
      candidates: [{ contentId: "gr_0002", matchedBy: "bm25" }],
    });
  });
});
