/**
 * @file apps/backend/src/modules/carryover-weight/nest/carryover-weight.module.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): NestJS module for the admin carryover-weight
 *   routes (`GET` and `PUT /v1/admin/carryover/weight`, AuthGuard + AdminGuard). Providers use `useFactory`
 *   + `inject`, as in `ReleaseFlagsModule`, because the dev loop emits no decorator metadata.
 */

import { Module } from "@nestjs/common";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { CarryoverWeightRepository } from "../repositories/carryover-weight.repository.js";
import { CarryoverWeightService } from "../services/carryover-weight.service.js";
import { CarryoverWeightAdminController } from "./carryover-weight-admin.controller.js";

@Module({
  imports: [GuardsModule],
  controllers: [CarryoverWeightAdminController],
  providers: [
    { provide: CarryoverWeightRepository, useFactory: () => new CarryoverWeightRepository() },
    {
      provide: CarryoverWeightService,
      useFactory: (repository: CarryoverWeightRepository) => new CarryoverWeightService(repository),
      inject: [CarryoverWeightRepository],
    },
  ],
})
export class CarryoverWeightModule {}
