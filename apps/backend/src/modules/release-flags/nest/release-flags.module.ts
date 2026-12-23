/**
 * @file apps/backend/src/modules/release-flags/nest/release-flags.module.ts
 * @description Epic 48 / Story 48-4: NestJS module for release feature flags. Exports the evaluator
 *   and `ReleaseFlagGuard`, and mounts the admin write route `PUT /v1/admin/flags/:flagKey`
 *   (AuthGuard + AdminGuard). Providers use `useFactory` + `inject`, as in `TelemetryModule`,
 *   because the dev loop emits no decorator metadata.
 */

import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import { ReleaseFlagAdminService } from "../services/release-flag-admin.service.js";
import { ReleaseFlagEvaluator } from "../services/release-flag.evaluator.js";
import { ReleaseFlagAdminController } from "./release-flag-admin.controller.js";
import { ReleaseFlagGuard } from "./release-flag.guard.js";

@Module({
  imports: [GuardsModule],
  controllers: [ReleaseFlagAdminController],
  providers: [
    { provide: ReleaseFlagRepository, useFactory: () => new ReleaseFlagRepository() },
    {
      provide: ReleaseFlagEvaluator,
      useFactory: (repository: ReleaseFlagRepository) => new ReleaseFlagEvaluator(repository),
      inject: [ReleaseFlagRepository],
    },
    {
      provide: ReleaseFlagAdminService,
      useFactory: (repository: ReleaseFlagRepository) => new ReleaseFlagAdminService(repository),
      inject: [ReleaseFlagRepository],
    },
    ReleaseFlagGuard,
  ],
  exports: [ReleaseFlagEvaluator, ReleaseFlagGuard],
})
export class ReleaseFlagsModule {}
