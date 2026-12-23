/**
 * @file apps/backend/src/modules/release-flags/__tests__/release-flag-evaluator.test.ts
 * @description Epic 48 / Story 48-4: unit tests for `ReleaseFlagEvaluator` and the pure `decide`
 *   table. Covers: no row is OFF, disabled is OFF (rollback), enabled with an empty cohort is ON for
 *   signed-in learners, cohort membership (in and out), guests are OFF, a read error fails closed,
 *   and an unknown key fails closed.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock("../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn, error: vi.fn(), debug: vi.fn() })),
}));

import { ReleaseFlagEvaluator, decide, decideGuest } from "../services/release-flag.evaluator.js";
import type { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import {
  RELEASE_FLAG_GUEST_POLICY,
  RELEASE_FLAG_KEYS,
  isReleaseFlagKey,
} from "../types/release-flags.js";

function makeRepo() {
  return { findByKey: vi.fn() };
}

describe("decide (Story 48-4 decision table)", () => {
  it("is OFF when there is no row", () => {
    expect(decide(null, "user-1")).toBe(false);
  });

  it("is OFF when the row is disabled, even for a listed cohort member (rollback)", () => {
    expect(
      decide({ flagKey: "bridge_enabled", isEnabled: false, rolloutCohort: ["user-1"] }, "user-1"),
    ).toBe(false);
  });

  it("is ON for every signed-in learner when enabled with an empty cohort", () => {
    expect(
      decide({ flagKey: "bridge_enabled", isEnabled: true, rolloutCohort: [] }, "user-9"),
    ).toBe(true);
  });

  it("treats a NULL cohort (written outside the app) as an empty allow-list", () => {
    expect(
      decide(
        { flagKey: "bridge_enabled", isEnabled: true, rolloutCohort: null as unknown as string[] },
        "user-9",
      ),
    ).toBe(true);
  });

  it("is ON only for members of a non-empty cohort", () => {
    const row = { flagKey: "month4_pivot_enabled", isEnabled: true, rolloutCohort: ["user-2"] };
    expect(decide(row, "user-2")).toBe(true);
    expect(decide(row, "user-1")).toBe(false);
  });
});

describe("ReleaseFlagEvaluator (Story 48-4)", () => {
  let repo: ReturnType<typeof makeRepo>;
  let evaluator: ReleaseFlagEvaluator;

  beforeEach(() => {
    vi.clearAllMocks();
    repo = makeRepo();
    evaluator = new ReleaseFlagEvaluator(repo as unknown as ReleaseFlagRepository);
  });

  it("evaluates a flag with no row as OFF", async () => {
    repo.findByKey.mockResolvedValue(null);
    await expect(evaluator.isEnabled("bridge_enabled", { userId: "user-1" })).resolves.toBe(false);
    expect(repo.findByKey).toHaveBeenCalledWith("bridge_enabled");
  });

  it("reads the stored row and applies cohort membership", async () => {
    repo.findByKey.mockResolvedValue({
      flagKey: "month4_pivot_enabled",
      isEnabled: true,
      rolloutCohort: ["user-2"],
    });
    await expect(evaluator.isEnabled("month4_pivot_enabled", { userId: "user-2" })).resolves.toBe(
      true,
    );
    await expect(evaluator.isEnabled("month4_pivot_enabled", { userId: "user-1" })).resolves.toBe(
      false,
    );
  });

  it("evaluates a guest (no userId) as OFF even when the flag is on for everyone", async () => {
    repo.findByKey.mockResolvedValue({
      flagKey: "writing_surface_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    await expect(evaluator.isEnabled("writing_surface_enabled", { userId: null })).resolves.toBe(
      false,
    );
    expect(repo.findByKey).not.toHaveBeenCalled();
  });

  it("evaluates a guest on a follow key (bridge) to the row value: ON when enabled for everyone", async () => {
    repo.findByKey.mockResolvedValue({
      flagKey: "bridge_enabled",
      isEnabled: true,
      rolloutCohort: [],
    });
    await expect(evaluator.isEnabled("bridge_enabled", { userId: null })).resolves.toBe(true);
    expect(repo.findByKey).toHaveBeenCalledWith("bridge_enabled");
  });

  it("evaluates a guest on a follow key (pivot) to OFF when the row is disabled", async () => {
    repo.findByKey.mockResolvedValue({
      flagKey: "month4_pivot_enabled",
      isEnabled: false,
      rolloutCohort: [],
    });
    await expect(evaluator.isEnabled("month4_pivot_enabled", { userId: null })).resolves.toBe(
      false,
    );
  });

  it("evaluates a guest on a follow key to OFF when the cohort is restricted (a guest is not named)", async () => {
    repo.findByKey.mockResolvedValue({
      flagKey: "bridge_enabled",
      isEnabled: true,
      rolloutCohort: ["user-1"],
    });
    await expect(evaluator.isEnabled("bridge_enabled", { userId: null })).resolves.toBe(false);
  });

  it("evaluates a guest on a follow key to OFF with no row", async () => {
    repo.findByKey.mockResolvedValue(null);
    await expect(evaluator.isEnabled("month4_pivot_enabled", { userId: null })).resolves.toBe(
      false,
    );
  });

  it("fails closed for a guest on a follow key when the row read throws", async () => {
    repo.findByKey.mockRejectedValue(new Error("connection reset"));
    await expect(evaluator.isEnabled("bridge_enabled", { userId: null })).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Failed to read release feature flag "bridge_enabled"'),
      expect.any(Error),
    );
  });

  it("fails closed when the row read throws", async () => {
    repo.findByKey.mockRejectedValue(new Error("connection reset"));
    await expect(evaluator.isEnabled("bridge_enabled", { userId: "user-1" })).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Failed to read release feature flag "bridge_enabled"'),
      expect.any(Error),
    );
  });

  it("fails closed for an unknown key without reading the store", async () => {
    await expect(
      evaluator.isEnabled("not_a_flag" as unknown as "bridge_enabled", { userId: "user-1" }),
    ).resolves.toBe(false);
    expect(repo.findByKey).not.toHaveBeenCalled();
  });
});

describe("decideGuest (Story 48-4, guest policy follow)", () => {
  it("is OFF with no row or a disabled row", () => {
    expect(decideGuest(null)).toBe(false);
    expect(decideGuest({ flagKey: "bridge_enabled", isEnabled: false, rolloutCohort: [] })).toBe(
      false,
    );
  });

  it("is ON when enabled with an empty or NULL cohort, and OFF for any non-empty cohort", () => {
    expect(decideGuest({ flagKey: "bridge_enabled", isEnabled: true, rolloutCohort: [] })).toBe(
      true,
    );
    expect(
      decideGuest({
        flagKey: "bridge_enabled",
        isEnabled: true,
        rolloutCohort: null as unknown as string[],
      }),
    ).toBe(true);
    expect(
      decideGuest({ flagKey: "bridge_enabled", isEnabled: true, rolloutCohort: ["u-1"] }),
    ).toBe(false);
  });
});

describe("release flag guest policy (Story 48-4, decision 2026-12-23)", () => {
  it("marks bridge_enabled and month4_pivot_enabled as follow and every other key as off", () => {
    expect(RELEASE_FLAG_GUEST_POLICY).toEqual({
      month4_pivot_enabled: "follow",
      bridge_enabled: "follow",
      writing_surface_enabled: "off",
      guardrail_nudges_enabled: "off",
    });
  });
});

describe("release flag key registry (Story 48-4)", () => {
  it("contains the pivot, bridge, writing and nudge keys, and no path switcher key", () => {
    expect(RELEASE_FLAG_KEYS).toEqual([
      "month4_pivot_enabled",
      "bridge_enabled",
      "writing_surface_enabled",
      "guardrail_nudges_enabled",
    ]);
    expect(isReleaseFlagKey("path_switcher_enabled")).toBe(false);
  });

  it("refuses anything outside the closed list", () => {
    expect(isReleaseFlagKey("month4_pivot_enabled")).toBe(true);
    expect(isReleaseFlagKey("AiFeatureFlag_key")).toBe(false);
    expect(isReleaseFlagKey(undefined)).toBe(false);
    expect(isReleaseFlagKey(42)).toBe(false);
  });
});
