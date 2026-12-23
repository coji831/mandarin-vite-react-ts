/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/index.ts
 * @description Epic 48 / Story 48-2: public surface of the curriculum HSK-level admin module.
 */

export {
  CURRICULUM_HSK_LEVEL_MAX,
  CURRICULUM_HSK_LEVEL_MIN,
  CurriculumItemNotFoundError,
  CurriculumMultiTagConflictError,
  type CharacterHskLevelRow,
  type WordHskLevelRow,
} from "./types/curriculum-hsk.js";
export { CurriculumHskAdminModule } from "./nest/curriculum-hsk-admin.module.js";
export { CurriculumHskAdminController } from "./nest/curriculum-hsk-admin.controller.js";
export { CurriculumHskAdminService } from "./services/curriculum-hsk-admin.service.js";
