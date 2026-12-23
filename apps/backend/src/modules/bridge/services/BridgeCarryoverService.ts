/**
 * @file apps/backend/src/modules/bridge/services/BridgeCarryoverService.ts
 * @description Epic 41 / Story 41-7 prerequisite: the read-only carryover summary.
 *
 * Reads the caller's SRS rows and the HSK 1-2 catalog through `BridgeRepository` and returns the
 * pure `computeCarryover` summary, weighted by the carryover weight in effect (Epic 48 / Story 48-2).
 * It writes nothing and never touches the learner track.
 */
import type { BridgeRepository } from "../repositories/BridgeRepository.js";
import {
  buildCarryoverInput,
  computeCarryover,
  type CarryoverSummary,
} from "./carryoverCalculator.js";
import {
  DEFAULT_CARRYOVER_WEIGHT_READER,
  type CarryoverWeightReader,
} from "./carryoverWeightReader.js";

export class BridgeCarryoverService {
  constructor(
    private readonly repository: BridgeRepository,
    private readonly weightReader: CarryoverWeightReader = DEFAULT_CARRYOVER_WEIGHT_READER,
  ) {}

  /** The carryover summary for one signed-in learner. Read-only. */
  async read(userId: string): Promise<CarryoverSummary> {
    const [rows, catalog, weight] = await Promise.all([
      this.repository.listLearnerRows(userId),
      this.repository.loadCatalog(),
      this.weightReader.readWeight(),
    ]);
    return computeCarryover(buildCarryoverInput(rows, catalog), weight);
  }
}
