/**
 * @file apps/backend/src/modules/bridge/services/BridgeCarryoverService.ts
 * @description Epic 41 / Story 41-7 prerequisite: the read-only carryover summary.
 *
 * Reads the caller's SRS rows and the HSK 1-2 catalog through `BridgeRepository` and returns the
 * pure `computeCarryover` summary. It writes nothing and never touches the learner track.
 */
import type { BridgeRepository } from "../repositories/BridgeRepository.js";
import {
  buildCarryoverInput,
  computeCarryover,
  type CarryoverSummary,
} from "./carryoverCalculator.js";

export class BridgeCarryoverService {
  constructor(private readonly repository: BridgeRepository) {}

  /** The carryover summary for one signed-in learner. Read-only. */
  async read(userId: string): Promise<CarryoverSummary> {
    const [rows, catalog] = await Promise.all([
      this.repository.listLearnerRows(userId),
      this.repository.loadCatalog(),
    ]);
    return computeCarryover(buildCarryoverInput(rows, catalog));
  }
}
