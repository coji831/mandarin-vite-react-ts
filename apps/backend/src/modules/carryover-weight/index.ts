/**
 * @file apps/backend/src/modules/carryover-weight/index.ts
 * @description Epic 48 / Story 48-2: public surface of the carryover-weight module.
 */

export {
  CARRYOVER_WEIGHT_DEFAULT,
  CARRYOVER_WEIGHT_MAX,
  CARRYOVER_WEIGHT_MIN,
  CarryoverWeightValidationError,
  type CarryoverWeightRow,
} from "./types/carryover-weight.js";
export { CarryoverWeightModule } from "./nest/carryover-weight.module.js";
export { CarryoverWeightService } from "./services/carryover-weight.service.js";
