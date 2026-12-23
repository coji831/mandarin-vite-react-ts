/**
 * @file apps/backend/src/modules/pivot/index.ts
 * @description Pivot module barrel (Epic 40 / Story 40-5). The neutral cross-module
 * surface for the pivot status: the consumers (progression, readers, study) import
 * `PivotModule` and `PivotStatusService` from here, never from the module's internals.
 */
export { PivotModule } from "./nest/pivot.module.js";
export { PivotStatusService, createPivotStatusService } from "./services/pivotStatus.js";
export { PivotLearnerStateReader } from "./services/PivotLearnerStateReader.js";
export type { PivotLearnerState } from "./services/PivotLearnerStateReader.js";
