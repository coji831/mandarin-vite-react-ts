/**
 * @file apps/backend/src/modules/progression/services/__tests__/pivotPreviewAcknowledge.test.ts
 * @description Epic 40 / Story 40-6: `ProgressionService.acknowledgePivotPreview` ensures the
 * PhaseGate exists, then writes the acknowledgment once. A repeat call is safe: the repository
 * write is set-once, so the service makes no second state change.
 */
import { describe, it, expect, vi } from "vitest";
import { ProgressionService } from "../ProgressionService.js";

function makeService(gate: { pivotPreviewAcknowledgedAt: Date | null } | null) {
  const repository = {
    findPhaseGateByUser: vi.fn(async () => gate),
    createPhaseGate: vi.fn(async () => ({ pivotPreviewAcknowledgedAt: null })),
    acknowledgePivotPreview: vi.fn(async () => 1),
  };
  const service = new ProgressionService(repository as never);
  return { repository, service };
}

describe("ProgressionService.acknowledgePivotPreview (Epic 40 / Story 40-6)", () => {
  it("writes the acknowledgment for an existing PhaseGate without creating one", async () => {
    const { repository, service } = makeService({ pivotPreviewAcknowledgedAt: null });
    const at = new Date("2026-12-20T10:00:00Z");

    await service.acknowledgePivotPreview("user-1", at);

    expect(repository.createPhaseGate).not.toHaveBeenCalled();
    expect(repository.acknowledgePivotPreview).toHaveBeenCalledWith("user-1", at);
  });

  it("creates the PhaseGate first when the learner has none", async () => {
    const { repository, service } = makeService(null);

    await service.acknowledgePivotPreview("user-1");

    expect(repository.createPhaseGate).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", currentPhase: 1 }),
    );
    expect(repository.acknowledgePivotPreview).toHaveBeenCalledWith("user-1", expect.any(Date));
  });

  it("a repeat call reaches the set-once write again and is not an error", async () => {
    const { repository, service } = makeService({ pivotPreviewAcknowledgedAt: new Date() });

    await service.acknowledgePivotPreview("user-1");
    await expect(service.acknowledgePivotPreview("user-1")).resolves.toBeUndefined();

    expect(repository.acknowledgePivotPreview).toHaveBeenCalledTimes(2);
  });
});
