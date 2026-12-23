/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/services/curriculum-hsk-admin.service.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): the admin write path for HSK levels. Builds
 *   the `CURRICULUM_EDIT` audit record (before and after values) and hands it to the repository,
 *   which persists it in the same transaction as the curriculum change.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import { buildAuditRecord, type AuditDetails } from "../../audit/index.js";
import type { CurriculumHskRepository } from "../repositories/curriculum-hsk.repository.js";
import {
  CURRICULUM_CHARACTER_TARGET_TYPE,
  CURRICULUM_WORD_TARGET_TYPE,
  type CharacterHskLevelRow,
  type WordHskLevelRow,
} from "../types/curriculum-hsk.js";

const logger = createLogger("CurriculumHskAdminService");

export const CURRICULUM_EDIT_ACTION = "CURRICULUM_EDIT";

export interface SetWordHskLevelInput {
  /** The verified admin's `User.id`, taken from the access token only. */
  actorUserId: string;
  wordId: string;
  hskLevel: number;
}

export interface SetCharacterHskLevelInput {
  actorUserId: string;
  characterId: string;
  hskLevel: number;
}

export class CurriculumHskAdminService {
  constructor(
    private readonly repository: CurriculumHskRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Sets `Word.hskLevel` and its level row, and appends one audit row. Throws; nothing is kept. */
  async setWordHskLevel(input: SetWordHskLevelInput): Promise<WordHskLevelRow> {
    const occurredAt = this.clock();
    try {
      return await this.repository.applyWordHskLevel(input.wordId, input.hskLevel, (prior) => {
        const details: AuditDetails = {
          previousHskLevel: prior.previousHskLevel,
          hskLevel: input.hskLevel,
        };
        return buildAuditRecord({
          actorUserId: input.actorUserId,
          action: CURRICULUM_EDIT_ACTION,
          targetType: CURRICULUM_WORD_TARGET_TYPE,
          targetId: input.wordId,
          occurredAt,
          details,
        });
      });
    } catch (error) {
      logger.error(`Failed to update curriculum HSK level for word "${input.wordId}"`, error);
      throw error;
    }
  }

  /** Sets `Character.hskLevel` and its level row, and appends one audit row. Throws; nothing is kept. */
  async setCharacterHskLevel(input: SetCharacterHskLevelInput): Promise<CharacterHskLevelRow> {
    const occurredAt = this.clock();
    try {
      return await this.repository.applyCharacterHskLevel(
        input.characterId,
        input.hskLevel,
        (prior) => {
          const details: AuditDetails = {
            previousHskLevel: prior.previousHskLevel,
            hskLevel: input.hskLevel,
          };
          return buildAuditRecord({
            actorUserId: input.actorUserId,
            action: CURRICULUM_EDIT_ACTION,
            targetType: CURRICULUM_CHARACTER_TARGET_TYPE,
            targetId: input.characterId,
            occurredAt,
            details,
          });
        },
      );
    } catch (error) {
      logger.error(
        `Failed to update curriculum HSK level for character "${input.characterId}"`,
        error,
      );
      throw error;
    }
  }
}
