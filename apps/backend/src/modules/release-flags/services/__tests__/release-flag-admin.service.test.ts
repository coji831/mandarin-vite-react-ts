/**
 * @file apps/backend/src/modules/release-flags/services/__tests__/release-flag-admin.service.test.ts
 * @description Epic 48 / Story 48-4 with 48-2 audit: the flag write builds one audit record that
 *   carries who (admin id), when (injected clock), what (flag key, before and after values). The
 *   repository is a fake, so the test reads the record the service hands to the transaction.
 */
import { describe, it, expect, vi } from "vitest";
import type { ReleaseFlagRepository } from "../../repositories/release-flag.repository.js";
import type { ReleaseFlagRow } from "../../types/release-flags.js";
import { ReleaseFlagAdminService } from "../release-flag-admin.service.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

const NOW = new Date("2026-12-23T09:30:00.000Z");

function fakeRepository(prior: ReleaseFlagRow | null) {
  const applyWithAudit = vi.fn(
    async (
      flagKey: string,
      next: { isEnabled: boolean; rolloutCohort: string[] },
      buildAudit: (p: ReleaseFlagRow | null) => unknown,
    ) => {
      const audit = buildAudit(prior);
      return { flagKey, isEnabled: next.isEnabled, rolloutCohort: next.rolloutCohort, audit };
    },
  );
  return { repository: { applyWithAudit } as unknown as ReleaseFlagRepository, applyWithAudit };
}

describe("ReleaseFlagAdminService.setFlag (Epic 48 / Story 48-4, audit 48-2)", () => {
  it("builds an audit record with who, when and what when the flag had no row", async () => {
    const { repository, applyWithAudit } = fakeRepository(null);
    const service = new ReleaseFlagAdminService(repository, () => NOW);

    const row = await service.setFlag({
      actorUserId: "admin-1",
      flagKey: "bridge_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });

    expect(applyWithAudit).toHaveBeenCalledWith(
      "bridge_enabled",
      { isEnabled: true, rolloutCohort: [] },
      expect.any(Function),
    );
    expect(row).toMatchObject({
      flagKey: "bridge_enabled",
      isEnabled: true,
      audit: {
        actorUserId: "admin-1",
        action: "FLAG_TOGGLE",
        targetType: "feature_flag",
        targetId: "bridge_enabled",
        occurredAt: NOW,
        details: {
          previousIsEnabled: null,
          isEnabled: true,
          previousRolloutCohort: null,
          rolloutCohort: "",
        },
      },
    });
  });

  it("records the prior state as the before value when the flag already had a row", async () => {
    const prior: ReleaseFlagRow = {
      flagKey: "path_switcher_enabled",
      isEnabled: false,
      rolloutCohort: ["u-1", "u-2"],
    };
    const { repository } = fakeRepository(prior);
    const service = new ReleaseFlagAdminService(repository, () => NOW);

    const row = await service.setFlag({
      actorUserId: "admin-9",
      flagKey: "path_switcher_enabled",
      isEnabled: true,
      rolloutCohort: ["u-3"],
    });

    expect(row).toMatchObject({
      audit: {
        actorUserId: "admin-9",
        targetId: "path_switcher_enabled",
        details: {
          previousIsEnabled: false,
          isEnabled: true,
          previousRolloutCohort: "u-1,u-2",
          rolloutCohort: "u-3",
        },
      },
    });
  });

  it("rethrows when the transactional write fails, so no success is reported", async () => {
    const applyWithAudit = vi.fn().mockRejectedValue(new Error("audit insert failed"));
    const service = new ReleaseFlagAdminService(
      { applyWithAudit } as unknown as ReleaseFlagRepository,
      () => NOW,
    );

    await expect(
      service.setFlag({
        actorUserId: "admin-1",
        flagKey: "bridge_enabled",
        isEnabled: true,
        rolloutCohort: [],
      }),
    ).rejects.toThrow("audit insert failed");
  });
});
