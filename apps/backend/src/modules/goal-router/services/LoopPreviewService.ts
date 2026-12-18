/**
 * @file apps/backend/src/modules/goal-router/services/LoopPreviewService.ts
 * @description Read-only loop preview service (Epic 35 / Story 35-13, D3).
 *
 * Resolves each `LoopPreviewResponse` slot through the injected
 * `LoopPreviewProviderMap`. A `null` provider (the `fastCasual` slot in 35)
 * yields `null` — no fabricated sample and no fallback provider. The service
 * never writes: it carries no repository or learner state.
 */
import type {
  LoopPreview,
  LoopPreviewProvider,
  LoopPreviewProviderMap,
  LoopPreviewResponse,
} from "@mandarin/shared-types";

export class LoopPreviewService {
  constructor(private readonly providers: LoopPreviewProviderMap) {}

  async getPreview(): Promise<LoopPreviewResponse> {
    const [standardHsk, fastCasual] = await Promise.all([
      this.resolveSlot(this.providers.standardHsk),
      this.resolveSlot(this.providers.fastCasual),
    ]);
    return { standardHsk, fastCasual };
  }

  private async resolveSlot(provider: LoopPreviewProvider | null): Promise<LoopPreview | null> {
    if (provider === null) return null;
    return provider.getPreview();
  }
}
