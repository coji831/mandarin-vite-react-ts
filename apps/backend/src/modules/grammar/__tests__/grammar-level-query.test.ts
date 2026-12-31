/**
 * @file apps/backend/src/modules/grammar/__tests__/grammar-level-query.test.ts
 * @description AC11 level-query verification (Epic 35 / Story 35-10).
 *
 * Drives the real Nest controller → service chain against an in-memory
 * repository mock backed by the authored content fixture
 * (`content/seed/phase2/grammar-patterns.json`). Proves that
 * `GET /v1/grammar/patterns?hskLevel=1..6` passes the numeric `hskLevel` filter
 * through and that the two levels together expose >= 148 patterns.
 *
 * The repository is mocked (no DB) — the real Prisma filter is covered by
 * GrammarRepository.test.ts and the DB-backed tests/integration/grammar-*.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException } from "@nestjs/common";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GrammarService } from "../services/GrammarService.js";
import { GrammarNestController } from "../nest/grammar-nest.controller.js";
import type { GrammarListParams, GrammarPatternSummary } from "../types/grammar.js";

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GRAMMAR_FILE = path.resolve(
  __dirname,
  "../../../../../../content/seed/phase2/grammar-patterns.json",
);

interface FixturePattern {
  content_id: string;
  name: string;
  structure: string;
  phase: number;
  hskLevel: number | null;
  sortOrder: number;
  examples?: Array<{ chinese: string }>;
}

const fixture = JSON.parse(fs.readFileSync(GRAMMAR_FILE, "utf-8")) as {
  patterns: FixturePattern[];
};

const summaries: GrammarPatternSummary[] = fixture.patterns.map((p) => ({
  id: p.content_id,
  name: p.name,
  structure: p.structure,
  phase: p.phase,
  hskLevel: p.hskLevel,
  sortOrder: p.sortOrder,
  exampleCount: p.examples?.length ?? 0,
  previewExample: p.examples?.[0]?.chinese ?? null,
}));

describe("GET /v1/grammar/patterns?hskLevel=1|2 (Story 35-10 / AC11)", () => {
  let controller: GrammarNestController;
  let findPatterns: ReturnType<typeof vi.fn>;
  let lastParams: GrammarListParams | undefined;

  beforeEach(() => {
    findPatterns = vi.fn(async (params: GrammarListParams) => {
      lastParams = params;
      const filtered =
        params.hskLevel === undefined
          ? summaries
          : summaries.filter((row) => row.hskLevel === params.hskLevel);
      const start = (params.page - 1) * params.pageSize;
      return { items: filtered.slice(start, start + params.pageSize), total: filtered.length };
    });
    const service = new GrammarService({ findPatterns } as never);
    controller = new GrammarNestController(service);
  });

  it("coerces hskLevel=1, passes it through, and returns the 60 HSK 1 patterns", async () => {
    const result = (await controller.list({
      hskLevel: "1",
      pageSize: "100",
    })) as { items: GrammarPatternSummary[]; total: number };

    expect(lastParams?.hskLevel).toBe(1);
    expect(result.total).toBe(60);
    expect(result.items).toHaveLength(60);
    expect(result.items.every((item) => item.hskLevel === 1)).toBe(true);
  });

  it("coerces hskLevel=2, passes it through, and returns the 88 HSK 2 patterns", async () => {
    const result = (await controller.list({
      hskLevel: "2",
      pageSize: "100",
    })) as { items: GrammarPatternSummary[]; total: number };

    expect(lastParams?.hskLevel).toBe(2);
    expect(result.total).toBe(88);
    expect(result.items).toHaveLength(88);
    expect(result.items.every((item) => item.hskLevel === 2)).toBe(true);
  });

  it("covers >= 148 HSK 1–2 patterns across levels 1 and 2", async () => {
    const level1 = (await controller.list({ hskLevel: "1", pageSize: "100" })) as {
      total: number;
    };
    const level2 = (await controller.list({ hskLevel: "2", pageSize: "100" })) as {
      total: number;
    };

    expect(level1.total + level2.total).toBeGreaterThanOrEqual(148);
    expect(level1.total + level2.total).toBe(148);
  });

  it.each(["3", "4", "5", "6"])(
    "accepts hskLevel %j (HSK 1 to 6) and passes it through to the repository",
    async (hskLevel) => {
      await expect(controller.list({ hskLevel, pageSize: "100" })).resolves.toBeDefined();
      expect(lastParams?.hskLevel).toBe(Number(hskLevel));
    },
  );

  it.each(["7", "0", "", "abc", "1.5"])(
    "rejects hskLevel %j (not an integer 1 to 6) with 400 before the repository is queried",
    async (hskLevel) => {
      await expect(controller.list({ hskLevel })).rejects.toBeInstanceOf(BadRequestException);
      expect(findPatterns).not.toHaveBeenCalled();
    },
  );

  it("unfiltered browse exposes all 153 patterns (L1 60 · L2 88 · L3 2 · L4 3)", async () => {
    const result = (await controller.list({ pageSize: "100" })) as { total: number };
    expect(result.total).toBe(153);
    expect(summaries.filter((s) => s.hskLevel === 1).length).toBe(60);
    expect(summaries.filter((s) => s.hskLevel === 2).length).toBe(88);
    expect(summaries.filter((s) => s.hskLevel === 3).length).toBe(2);
    expect(summaries.filter((s) => s.hskLevel === 4).length).toBe(3);
  });
});
