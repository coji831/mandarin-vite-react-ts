/**
 * @file apps/backend/src/modules/bridge/services/carryoverWeightReader.ts
 * @description Epic 48 / Story 48-2 wiring: the port through which the bridge carryover read and confirm
 *   obtain the carryover weight in effect. `CarryoverWeightService` satisfies it structurally, and
 *   `bridge.module` passes the real service. The default reader returns the code default and exists only
 *   for callers built without a weight source; the stored value is never read by the pure maths.
 */

import { CARRYOVER_WEIGHT_DEFAULT } from "../../carryover-weight/types/carryover-weight.js";

/** Reads the carryover weight in effect: the stored value, or the default when none is stored. */
export interface CarryoverWeightReader {
  readWeight(): Promise<number>;
}

/** Used only when a bridge service is built without a weight source. */
export const DEFAULT_CARRYOVER_WEIGHT_READER: CarryoverWeightReader = {
  readWeight: async () => CARRYOVER_WEIGHT_DEFAULT,
};
