/**
 * @file apps/backend/src/modules/assistant/repositories/ExplainCacheRepository.ts
 * @description Prisma-backed `ExplainCacheStore` (Epic 42 / Story 42-5). Services never touch
 *   Prisma directly; the explain service depends on the `ExplainCacheStore` interface only.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  ExplainCacheKey,
  ExplainCacheRow,
  ExplainCacheStore,
  NewGeneratedExplainRow,
} from "../types/explain.js";

const EXPLAIN_CACHE_SELECT = {
  id: true,
  contentId: true,
  kind: true,
  level: true,
  body: true,
  source: true,
  truncated: true,
} as const;

interface ExplainCacheDbRow {
  id: string;
  contentId: string;
  kind: string;
  level: number;
  body: string;
  source: string;
  truncated: boolean;
}

function toRow(row: ExplainCacheDbRow): ExplainCacheRow {
  if (row.source !== "curated" && row.source !== "generated") {
    throw new Error(`Failed to read explain cache row: unknown source "${row.source}"`);
  }
  return {
    id: row.id,
    contentId: row.contentId,
    kind: row.kind,
    level: row.level,
    body: row.body,
    source: row.source,
    truncated: row.truncated,
  };
}

function uniqueWhere(key: ExplainCacheKey) {
  return {
    contentId_kind_level: { contentId: key.contentId, kind: key.kind, level: key.level },
  };
}

export class ExplainCacheRepository implements ExplainCacheStore {
  async findByKey(key: ExplainCacheKey): Promise<ExplainCacheRow | null> {
    try {
      const row = await prisma.explainCache.findUnique({
        where: uniqueWhere(key),
        select: EXPLAIN_CACHE_SELECT,
      });
      return row === null ? null : toRow(row);
    } catch (error) {
      throw new Error("Failed to find explain cache row", { cause: error });
    }
  }

  async insertGenerated(row: NewGeneratedExplainRow): Promise<ExplainCacheRow> {
    try {
      await prisma.explainCache.createMany({
        data: [
          {
            contentId: row.contentId,
            kind: row.kind,
            level: row.level,
            body: row.body,
            source: "generated",
            truncated: row.truncated,
          },
        ],
        skipDuplicates: true,
      });
      const stored = await prisma.explainCache.findUnique({
        where: uniqueWhere(row),
        select: EXPLAIN_CACHE_SELECT,
      });
      if (stored === null) {
        throw new Error("explain cache row missing after insert");
      }
      return toRow(stored);
    } catch (error) {
      throw new Error("Failed to insert generated explain cache row", { cause: error });
    }
  }
}
