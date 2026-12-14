/**
 * @file apps/backend/src/modules/tone-gate/services/ToneGateService.ts
 * @description Business logic for the tone-gate module (Epic 29 / Stories
 *   29.1 + 29.4).
 *
 * Returns the 20 inert minimal-pair drills and the server-side status
 * (`{ passed }`) — registered from `PhaseGate.toneGatePassed`, guest from the
 * signed HttpOnly gate token. Scoring (29.3), the guest attempt budget (29.5)
 * and pass-token issuance are not part of this module yet — there is no
 * fallback scoring path anywhere in this module.
 */

import type { ToneGateRepository } from "../repositories/ToneGateRepository.js";
import type { ToneGatePassRepository } from "../../../shared/infrastructure/repositories/ToneGatePassRepository.js";
import type { ToneGateTokenService } from "../../../shared/infrastructure/security/ToneGateTokenService.js";
import type { ToneGateDrillDto, ToneGateStatusDto } from "../types/index.js";

export class ToneGateService {
  constructor(
    private readonly toneGateRepository: ToneGateRepository,
    private readonly toneGatePassRepository: ToneGatePassRepository,
    private readonly toneGateTokenService: ToneGateTokenService,
  ) {}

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

  /** Registered caller: read `PhaseGate.toneGatePassed` server-side. */
  async getStatusForRegisteredUser(userId: string): Promise<ToneGateStatusDto> {
    const passed = await this.toneGatePassRepository.isToneGatePassed(userId);
    return { passed };
  }

  /** Guest caller: verify the server-signed HttpOnly gate token. */
  getStatusForGuestToken(token: string | undefined): ToneGateStatusDto {
    return { passed: this.toneGateTokenService.isValidToken(token) };
  }
}
