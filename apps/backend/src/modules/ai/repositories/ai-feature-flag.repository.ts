/**
 * @file apps/backend/src/modules/ai/repositories/ai-feature-flag.repository.ts
 * @description Prisma access for the `AiFeatureFlag` table (Epic 34 / Story
 *   34-2). The only production file that touches `prisma.aiFeatureFlag`.
 */

import type { Prisma } from "@prisma/client";
import { prisma } from "../../../shared/infrastructure/database/client.js";

export interface AiFeatureFlagRow {
  key: string;
  value: unknown;
}

export class AIFeatureFlagRepository {
  async findByKey(key: string): Promise<AiFeatureFlagRow | null> {
    const row = await prisma.aiFeatureFlag.findUnique({ where: { key } });
    return row ? { key: row.key, value: row.value } : null;
  }

  async findAll(): Promise<AiFeatureFlagRow[]> {
    const rows = await prisma.aiFeatureFlag.findMany();
    return rows.map((row) => ({ key: row.key, value: row.value }));
  }

  async upsert(key: string, value: unknown): Promise<void> {
    const json = value as Prisma.InputJsonValue;
    await prisma.aiFeatureFlag.upsert({
      where: { key },
      create: { key, value: json },
      update: { value: json },
    });
  }
}
