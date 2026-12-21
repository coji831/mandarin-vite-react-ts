/**
 * @file apps/backend/src/modules/review/repositories/__tests__/UserSrsParamsRepository.test.ts
 * @description Epic 45 / Story 45-03: read-on-schedule with default fallback, bad-row warning,
 * and retention/weight validation on the write path.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  DEFAULT_PARAMS,
  FSRS_VERSION,
  InvalidRetentionError,
  InvalidWeightsError,
} from "@mandarin/srs-core";

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: () => ({ warn }),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    userSrsParams: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

import { prisma } from "../../../../shared/infrastructure/database/client.js";
import { UserSrsParamsRepository } from "../UserSrsParamsRepository.js";

const findUnique = prisma.userSrsParams.findUnique as unknown as ReturnType<typeof vi.fn>;
const upsert = prisma.userSrsParams.upsert as unknown as ReturnType<typeof vi.fn>;

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: "row-1",
    userId: "user-1",
    fsrsVersion: FSRS_VERSION,
    requestRetention: 0.87,
    weights: Array.from({ length: 21 }, (_, i) => i + 1),
    source: "fitted",
    updatedAt: new Date(0),
    ...overrides,
  };
}

describe("UserSrsParamsRepository.findParams (Story 45-03)", () => {
  let repository: UserSrsParamsRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new UserSrsParamsRepository();
  });

  it("returns DEFAULT_PARAMS and creates no row when none exists", async () => {
    findUnique.mockResolvedValue(null);

    const params = await repository.findParams("user-1");

    expect(params).toBe(DEFAULT_PARAMS);
    expect(upsert).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("returns DEFAULT_PARAMS without any Prisma call for a guest (no userId)", async () => {
    const params = await repository.findParams(undefined);

    expect(params).toBe(DEFAULT_PARAMS);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("returns the stored retention and weights for a valid row", async () => {
    const stored = row();
    findUnique.mockResolvedValue(stored);

    const params = await repository.findParams("user-1");

    expect(params.requestRetention).toBe(0.87);
    expect(params.weights).toEqual(stored.weights);
    expect(warn).not.toHaveBeenCalled();
  });

  it("falls back to DEFAULT_PARAMS and logs a warning when retention is outside 0.85-0.90", async () => {
    findUnique.mockResolvedValue(row({ requestRetention: 0.95 }));

    const params = await repository.findParams("user-1");

    expect(params).toBe(DEFAULT_PARAMS);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("user-1");
    expect(warn.mock.calls[0][0]).toContain("requestRetention");
  });

  it("falls back to DEFAULT_PARAMS and logs a warning when the weight count is not 21", async () => {
    findUnique.mockResolvedValue(row({ weights: [1, 2, 3] }));

    const params = await repository.findParams("user-1");

    expect(params).toBe(DEFAULT_PARAMS);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("expected 21 finite numbers");
  });

  it("falls back to DEFAULT_PARAMS and logs a warning when a weight is non-finite", async () => {
    const weights = Array.from({ length: 21 }, () => 1);
    weights[5] = Number.POSITIVE_INFINITY;
    findUnique.mockResolvedValue(row({ weights }));

    const params = await repository.findParams("user-1");

    expect(params).toBe(DEFAULT_PARAMS);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("non-finite");
  });

  it("falls back to DEFAULT_PARAMS and logs a warning when weights are not an array", async () => {
    findUnique.mockResolvedValue(row({ weights: null }));

    const params = await repository.findParams("user-1");

    expect(params).toBe(DEFAULT_PARAMS);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("UserSrsParamsRepository write path (Story 45-03)", () => {
  let repository: UserSrsParamsRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new UserSrsParamsRepository();
  });

  it("rejects a retention outside 0.85-0.90 with InvalidRetentionError before any Prisma call", async () => {
    await expect(repository.saveRetention("user-1", 0.95)).rejects.toBeInstanceOf(
      InvalidRetentionError,
    );
    await expect(repository.saveRetention("user-1", 0.84)).rejects.toBeInstanceOf(
      InvalidRetentionError,
    );
    expect(upsert).not.toHaveBeenCalled();
  });

  it("saves a valid retention change, creating the row with default weights", async () => {
    await repository.saveRetention("user-1", 0.85);

    expect(upsert).toHaveBeenCalledTimes(1);
    const args = upsert.mock.calls[0][0];
    expect(args.where).toEqual({ userId: "user-1" });
    expect(args.update).toEqual({ requestRetention: 0.85 });
    expect(args.create.source).toBe("default");
    expect(args.create.fsrsVersion).toBe(FSRS_VERSION);
    expect(args.create.weights).toEqual([...DEFAULT_PARAMS.weights]);
  });

  it("saves a fitted set with source 'fitted'", async () => {
    const weights = Array.from({ length: 21 }, () => 0.5);

    const fittedAt = new Date("2026-12-21T00:00:00.000Z");
    await repository.saveFit(
      "user-1",
      { requestRetention: 0.9, weights },
      { fittedAt, reviewCountAtFit: 400 },
    );

    const args = upsert.mock.calls[0][0];
    expect(args.update).toEqual({
      fsrsVersion: FSRS_VERSION,
      requestRetention: 0.9,
      weights,
      source: "fitted",
      fittedAt,
      reviewCountAtFit: 400,
    });
    expect(args.create.userId).toBe("user-1");
    expect(args.create.reviewCountAtFit).toBe(400);
  });

  it("rejects a fit with the wrong weight count before any Prisma call", async () => {
    await expect(
      repository.saveFit(
        "user-1",
        { requestRetention: 0.9, weights: [1, 2] },
        { fittedAt: new Date(0), reviewCountAtFit: 400 },
      ),
    ).rejects.toBeInstanceOf(InvalidWeightsError);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects a fit with an out-of-band retention before any Prisma call", async () => {
    const weights = Array.from({ length: 21 }, () => 0.5);
    await expect(
      repository.saveFit(
        "user-1",
        { requestRetention: 0.8, weights },
        { fittedAt: new Date(0), reviewCountAtFit: 400 },
      ),
    ).rejects.toBeInstanceOf(InvalidRetentionError);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects a fit with an invalid fit state before any Prisma call", async () => {
    const weights = Array.from({ length: 21 }, () => 0.5);
    await expect(
      repository.saveFit(
        "user-1",
        { requestRetention: 0.9, weights },
        { fittedAt: new Date("not a date"), reviewCountAtFit: 400 },
      ),
    ).rejects.toThrow("Failed to save fitted parameters");
    await expect(
      repository.saveFit(
        "user-1",
        { requestRetention: 0.9, weights },
        { fittedAt: new Date(0), reviewCountAtFit: -1 },
      ),
    ).rejects.toThrow("Failed to save fitted parameters");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("findFitState returns null for a missing or never-fitted row", async () => {
    findUnique.mockResolvedValueOnce(null);
    expect(await repository.findFitState("user-1")).toBeNull();
    findUnique.mockResolvedValueOnce({ fittedAt: null, reviewCountAtFit: null });
    expect(await repository.findFitState("user-1")).toBeNull();
  });

  it("findFitState returns the last fit's cadence state", async () => {
    const fittedAt = new Date("2026-12-01T00:00:00.000Z");
    findUnique.mockResolvedValueOnce({ fittedAt, reviewCountAtFit: 512 });
    expect(await repository.findFitState("user-1")).toEqual({ fittedAt, reviewCountAtFit: 512 });
  });

  it("refuses to write without a userId", async () => {
    await expect(repository.saveRetention(undefined as unknown as string, 0.9)).rejects.toThrow(
      "Failed to save retention",
    );
    expect(upsert).not.toHaveBeenCalled();
  });
});
