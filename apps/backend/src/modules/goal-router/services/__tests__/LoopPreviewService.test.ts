/**
 * @file apps/backend/src/modules/goal-router/services/__tests__/LoopPreviewService.test.ts
 * @description Unit tests for `LoopPreviewService` (Epic 35 / Story 35-13):
 *   slot mapping through the provider map, null-slot honesty and failure
 *   propagation for the controller's 500 envelope.
 */
import { describe, it, expect, vi } from "vitest";
import type { LoopPreview } from "@mandarin/shared-types";
import { LoopPreviewService } from "../LoopPreviewService.js";

const STANDARD_PREVIEW: LoopPreview = {
  track: "standard_hsk",
  title: "Standard HSK Loop",
  summary: "summary",
  composition: [],
  sampleItems: [],
};

const FAST_PREVIEW: LoopPreview = {
  track: "fast_casual",
  title: "Fast Casual Loop",
  summary: "summary",
  composition: [],
  sampleItems: [],
};

describe("LoopPreviewService (Epic 35 / Story 35-13)", () => {
  it("serves the standard_hsk preview and an honest null for the null fastCasual slot", async () => {
    const standardHsk = {
      track: "standard_hsk" as const,
      getPreview: vi.fn().mockResolvedValue(STANDARD_PREVIEW),
    };
    const service = new LoopPreviewService({ standardHsk, fastCasual: null });

    const result = await service.getPreview();

    expect(result).toEqual({ standardHsk: STANDARD_PREVIEW, fastCasual: null });
    expect(standardHsk.getPreview).toHaveBeenCalledTimes(1);
  });

  it("fills the fastCasual slot when a provider is registered (Epic 38-ready)", async () => {
    const standardHsk = {
      track: "standard_hsk" as const,
      getPreview: vi.fn().mockResolvedValue(STANDARD_PREVIEW),
    };
    const fastCasual = {
      track: "fast_casual" as const,
      getPreview: vi.fn().mockResolvedValue(FAST_PREVIEW),
    };
    const service = new LoopPreviewService({ standardHsk, fastCasual });

    const result = await service.getPreview();

    expect(result).toEqual({ standardHsk: STANDARD_PREVIEW, fastCasual: FAST_PREVIEW });
    expect(fastCasual.getPreview).toHaveBeenCalledTimes(1);
  });

  it("propagates a provider failure so the controller can map it to a 500 envelope", async () => {
    const standardHsk = {
      track: "standard_hsk" as const,
      getPreview: vi.fn().mockRejectedValue(new Error("provider down")),
    };
    const service = new LoopPreviewService({ standardHsk, fastCasual: null });

    await expect(service.getPreview()).rejects.toThrow("provider down");
  });
});
