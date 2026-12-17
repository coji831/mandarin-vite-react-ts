/**
 * @file apps/backend/src/modules/activity/nest/activity.module.ts
 * @description NestJS `@Module` for the activity module (Epic 32 / Story 32-3).
 *
 * Wires `ActivityEventRepository`, `ActivityService` and
 * `ActivityRetentionService` via `useFactory` providers (tsx/esbuild emits no
 * decorator metadata in the dev loop). No controllers and no cross-module
 * imports: `ActivityService.record` is the single public write entry point and
 * the repository stays private to this module.
 */

import { Module } from "@nestjs/common";
import { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";
import { ActivityRetentionService } from "../services/ActivityRetentionService.js";
import { ActivityService } from "../services/ActivityService.js";

@Module({
  providers: [
    { provide: ActivityEventRepository, useFactory: () => new ActivityEventRepository() },
    {
      provide: ActivityService,
      useFactory: (repository: ActivityEventRepository) => new ActivityService(repository),
      inject: [ActivityEventRepository],
    },
    {
      provide: ActivityRetentionService,
      useFactory: (repository: ActivityEventRepository) => new ActivityRetentionService(repository),
      inject: [ActivityEventRepository],
    },
  ],
  exports: [ActivityService, ActivityRetentionService],
})
export class ActivityModule {}
