/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/nest/curriculum-hsk-admin.module.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): NestJS module for the admin HSK-level write
 *   routes. Mounts `PUT /v1/admin/curriculum/words/:wordId/hsk-level` and
 *   `PUT /v1/admin/curriculum/characters/:characterId/hsk-level` (AuthGuard + AdminGuard). Providers use
 *   `useFactory` + `inject`, as in `ReleaseFlagsModule`, because the dev loop emits no decorator metadata.
 */

import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { CurriculumHskRepository } from "../repositories/curriculum-hsk.repository.js";
import { CurriculumHskAdminService } from "../services/curriculum-hsk-admin.service.js";
import { CurriculumHskAdminController } from "./curriculum-hsk-admin.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [CurriculumHskAdminController],
  providers: [
    { provide: CurriculumHskRepository, useFactory: () => new CurriculumHskRepository() },
    {
      provide: CurriculumHskAdminService,
      useFactory: (repository: CurriculumHskRepository) =>
        new CurriculumHskAdminService(repository),
      inject: [CurriculumHskRepository],
    },
  ],
})
export class CurriculumHskAdminModule {}
