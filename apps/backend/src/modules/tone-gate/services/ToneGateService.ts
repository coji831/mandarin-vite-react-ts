/**
 * @file apps/backend/src/modules/tone-gate/services/ToneGateService.ts
 * @description Business logic for the tone-gate module (Epic 29 / Story 29.1).
 *
 * Inert reference-data read only: returns the 20 minimal-pair drills. Scoring
 * (29.3), the guest attempt budget (29.5) and pass-token issuance are not part
 * of this story — there is no fallback scoring path anywhere in this module.
 */

import type { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import type { ToneGateDrillDto } from "../types/index.js";

export class ToneGateService {
  constructor(private readonly toneGateRepository: ToneGateRepository) {}

  /** Return the 20 minimal-pair drills in stable id order. */
  async getDrills(): Promise<ToneGateDrillDto[]> {
    const drills = await this.toneGateRepository.findAllDrills();
    return drills.map((drill) => ({
      id: drill.id,
      chinese: drill.chinese,
      firstPinyin: drill.firstPinyin,
      secondPinyin: drill.secondPinyin,
      firstTone: drill.firstTone,
      secondTone: drill.secondTone,
      tonePattern: drill.tonePattern,
      audioRef: drill.audioRef,
    }));
  }
}
