/**
 * @file apps/backend/src/modules/ai/__tests__/golden-set-linkage.test.ts
 * @description Golden-set linkage for Epic 42 / Story 42-8. Reads the committed Epic 34 fixture
 *   (`fixtures/golden-set-outcomes.json`, goldenSetId `rag-1-v1`) and asserts the exact
 *   low-confidence rate and retrieval-hit rate over the Explain and Conversation surfaces.
 *   The fixture carries outcome rows only (no query text and no expected content id), so
 *   top-1 accuracy cannot be computed from it; that gap is recorded in the verification artifact.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RETRIEVAL_SURFACES } from "../services/rag-metrics.service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = path.join(__dirname, "fixtures", "golden-set-outcomes.json");
const GOLDEN_SET_ID = "rag-1-v1";

interface GoldenOutcomeRow {
  id: string;
  surface: string;
  retrievalHit: boolean | null;
  lowConfidence: boolean | null;
  redirect: boolean | null;
  goldenSetId: string | null;
}

const goldenRows = JSON.parse(fs.readFileSync(FIXTURE_PATH, "utf-8")) as GoldenOutcomeRow[];
const retrievalSurfaces: readonly string[] = RETRIEVAL_SURFACES;

function rate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

describe("golden set linkage (Epic 42 / Story 42-8)", () => {
  it("links every fixture row to the rag-1-v1 golden set", () => {
    expect(goldenRows.length).toBe(9);
    expect(goldenRows.every((row) => row.goldenSetId === GOLDEN_SET_ID)).toBe(true);
  });

  it("records the low-confidence rate over retrieval surfaces (2 of 5 measured turns)", () => {
    const measured = goldenRows.filter(
      (row) => retrievalSurfaces.includes(row.surface) && row.lowConfidence !== null,
    );
    const lowConfidence = measured.filter((row) => row.lowConfidence === true);
    expect(measured.map((row) => row.id)).toEqual([
      "gs-explain-1",
      "gs-explain-2",
      "gs-explain-3",
      "gs-conversation-4",
      "gs-conversation-5",
    ]);
    expect(lowConfidence.map((row) => row.id)).toEqual(["gs-explain-3", "gs-conversation-4"]);
    expect(rate(lowConfidence.length, measured.length)).toBeCloseTo(0.4, 10);
  });

  it("records the retrieval-hit rate over retrieval surfaces (4 of 6 measured turns)", () => {
    const measured = goldenRows.filter(
      (row) => retrievalSurfaces.includes(row.surface) && row.retrievalHit !== null,
    );
    const hits = measured.filter((row) => row.retrievalHit === true);
    expect(measured).toHaveLength(6);
    expect(hits).toHaveLength(4);
    expect(rate(hits.length, measured.length)).toBeCloseTo(4 / 6, 10);
  });

  it("excludes non-retrieval surfaces from both rates", () => {
    const nonRetrieval = goldenRows.filter((row) => !retrievalSurfaces.includes(row.surface));
    expect(nonRetrieval.map((row) => row.id)).toEqual(["gs-mnemonics-6", "gs-quiz-feedback-9"]);
  });
});
