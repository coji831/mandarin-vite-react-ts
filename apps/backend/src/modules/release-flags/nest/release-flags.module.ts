/**
 * @file apps/backend/src/modules/release-flags/nest/release-flags.module.ts
 * @description Epic 48 / Story 48-4: NestJS module for release feature flags. Exports the evaluator
 *   and `ReleaseFlagGuard`. Providers use `useFactory` + `inject`, as in `TelemetryModule`, because
 *   the dev loop emits no decorator metadata.
 */

import { Module } from "@nestjs/common";
import { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import { ReleaseFlagEvaluator } from "../services/release-flag.evaluator.js";
import { ReleaseFlagGuard } from "./release-flag.guard.js";

@Module({
  providers: [
    { provide: ReleaseFlagRepository, useFactory: () => new ReleaseFlagRepository() },
    {
      provide: ReleaseFlagEvaluator,
      useFactory: (repository: ReleaseFlagRepository) => new ReleaseFlagEvaluator(repository),
      inject: [ReleaseFlagRepository],
    },
    ReleaseFlagGuard,
  ],
  exports: [ReleaseFlagEvaluator, ReleaseFlagGuard],
})
export class ReleaseFlagsModule {}
