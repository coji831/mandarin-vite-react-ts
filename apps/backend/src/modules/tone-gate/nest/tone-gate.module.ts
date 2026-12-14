/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate.module.ts
 * @description NestJS `@Module` for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Wires `ToneGateRepository` (drill Prisma data access) + the shared
 * `ToneGatePassRepository` + `ToneGateTokenService` into `ToneGateService` via
 * `useFactory` + `@Inject()` (tsx/esbuild emits no decorator metadata in the
 * dev loop). Imports `SharedModule` for the tone-gate pass read / token
 * service and `GuardsModule` for the status route's `OptionalAuthGuard`. No
 * cross-module circular dependency (GuardsModule depends only on SharedModule).
 */

import { Module } from "@nestjs/common";
import { ToneGateNestController } from "./tone-gate-nest.controller.js";
import { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import { ToneGateService } from "../services/ToneGateService.js";
import { GuardsModule } from "../../../nest/guards/guards.module.js";
import { SharedModule } from "../../../nest/shared/shared.module.js";
import { ToneGatePassRepository } from "../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import { ToneGateTokenService } from "../../../shared/infrastructure/security/ToneGateTokenService.js";

@Module({
  imports: [SharedModule, GuardsModule],
  controllers: [ToneGateNestController],
  providers: [
    { provide: ToneGateRepository, useFactory: () => new ToneGateRepository() },
    {
      provide: ToneGateService,
      useFactory: (
        toneGateRepository: ToneGateRepository,
        toneGatePassRepository: ToneGatePassRepository,
        toneGateTokenService: ToneGateTokenService,
      ) => new ToneGateService(toneGateRepository, toneGatePassRepository, toneGateTokenService),
      inject: [ToneGateRepository, ToneGatePassRepository, ToneGateTokenService],
    },
  ],
  exports: [ToneGateService],
})
export class ToneGateModule {}
