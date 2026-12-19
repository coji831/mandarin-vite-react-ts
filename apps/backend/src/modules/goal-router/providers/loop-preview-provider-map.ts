/**
 * @file apps/backend/src/modules/goal-router/providers/loop-preview-provider-map.ts
 * @description Provider map for the goal-router loop preview (Epic 35 /
 * Story 35-13, D3).
 *
 * Maps each `LoopPreviewResponse` slot to its provider. Story 35-13 registered
 * `standardHsk`; Story 38-5 registers the real `fastCasual` adapter. A slot
 * left `null` is still served honestly as `null`, never a fabricated sample.
 */
import type { LoopPreviewProviderMap } from "@mandarin/shared-types";
import type { FastCasualLoopPreviewProvider } from "./FastCasualLoopPreviewProvider.js";
import type { StandardHskLoopPreviewProvider } from "./StandardHskLoopPreviewProvider.js";

export function createLoopPreviewProviderMap(
  standardHsk: StandardHskLoopPreviewProvider,
  fastCasual: FastCasualLoopPreviewProvider | null = null,
): LoopPreviewProviderMap {
  return {
    standardHsk,
    fastCasual,
  };
}
