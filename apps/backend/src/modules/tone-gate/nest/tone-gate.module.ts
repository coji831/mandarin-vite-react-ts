/**
 * @file apps/backend/src/modules/tone-gate/nest/tone-gate.module.ts
 * @description NestJS `@Module` for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Wires `ToneGateRepository` (Prisma data access) → `ToneGateService` via
 * `useFactory` + `@Inject()` (tsx/esbuild emits no decorator metadata in the
 * dev loop). The drills route is public static reference data, so the module
 * imports no auth/guard module yet.
 */

import { Module } from "@nestjs/common";
import { ToneGateNestController } from "./tone-gate-nest.controller.js";
import { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import { ToneGateService } from "../services/ToneGateService.js";

@Module({
  controllers: [ToneGateNestController],
  providers: [
    { provide: ToneGateRepository, useFactory: () => new ToneGateRepository() },
    {
      provide: ToneGateService,
      useFactory: (toneGateRepository: ToneGateRepository) =>
        new ToneGateService(toneGateRepository),
      inject: [ToneGateRepository],
    },
  ],
  exports: [ToneGateService],
})
export class ToneGateModule {}
