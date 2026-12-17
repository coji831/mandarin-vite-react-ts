/**
 * @file apps/backend/src/modules/speech-scoring/repositories/__tests__/ScoringAttemptRepository.test.ts
 * @description Unit tests for `ScoringAttemptRepository` (Epic 31 / Story
 * 31-3) with a mocked Prisma client (no DB): lookup by key, result-only save
 * (no audio / f0 columns or Buffer values), row mapping round-trip and the
 * unique-constraint helper.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import type { StoredScoringAttempt } from "../../types/index.js";

const mockPrisma = {
  toneGateAttempt: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
  },
};

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: mockPrisma,
}));

const { ScoringAttemptRepository, isUniqueConstraintError } =
  await import("../ScoringAttemptRepository.js");

const VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "pass", label: "má" },
  ],
  summary: "Both syllables matched.",
};

const ATTEMPT: StoredScoringAttempt = {
  idempotencyKey: "take-1",
  ownerKey: "user:user-1",
  isGuest: false,
  mode: "read-aloud",
  drillId: "pair-1",
  drillIndex: 0,
  totalDrills: 2,
  attemptNumber: 1,
  status: "in_progress",
  verdict: VERDICT,
  failingPairs: [],
  nextStep: null,
  quotaState: null,
};

function prismaRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "row-1",
    idempotencyKey: ATTEMPT.idempotencyKey,
    ownerKey: ATTEMPT.ownerKey,
    isGuest: ATTEMPT.isGuest,
    mode: ATTEMPT.mode,
    drillId: ATTEMPT.drillId,
    drillIndex: ATTEMPT.drillIndex,
    totalDrills: ATTEMPT.totalDrills,
    attemptNumber: ATTEMPT.attemptNumber,
    status: ATTEMPT.status,
    verdict: ATTEMPT.verdict,
    failingPairs: ATTEMPT.failingPairs,
    nextStep: ATTEMPT.nextStep,
    quotaState: ATTEMPT.quotaState,
    createdAt: new Date("2026-12-17T12:00:00.000Z"),
    ...overrides,
  };
}

describe("ScoringAttemptRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("finds a stored attempt by idempotency key and maps the row", async () => {
    mockPrisma.toneGateAttempt.findUnique.mockResolvedValue(prismaRow());
    const repository = new ScoringAttemptRepository();

    const found = await repository.findByIdempotencyKey("take-1");

    expect(mockPrisma.toneGateAttempt.findUnique).toHaveBeenCalledWith({
      where: { idempotencyKey: "take-1" },
    });
    expect(found).toEqual(ATTEMPT);
  });

  it("returns null when no row exists for the key", async () => {
    mockPrisma.toneGateAttempt.findUnique.mockResolvedValue(null);
    const repository = new ScoringAttemptRepository();

    await expect(repository.findByIdempotencyKey("unknown")).resolves.toBeNull();
  });

  it("saves only result columns — never audio, f0 or any Buffer", async () => {
    mockPrisma.toneGateAttempt.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        ...prismaRow(),
        ...data,
      }),
    );
    const repository = new ScoringAttemptRepository();

    const saved = await repository.save(ATTEMPT);

    expect(saved).toEqual(ATTEMPT);
    const args = mockPrisma.toneGateAttempt.create.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(args).toBeDefined();
    const keys = Object.keys(args.data);
    expect(keys.sort()).toEqual(
      [
        "attemptNumber",
        "drillId",
        "drillIndex",
        "failingPairs",
        "idempotencyKey",
        "isGuest",
        "mode",
        "nextStep",
        "ownerKey",
        "quotaState",
        "status",
        "totalDrills",
        "verdict",
      ].sort(),
    );
    expect(keys).not.toContain("audio");
    expect(keys).not.toContain("f0");
    for (const value of Object.values(args.data)) {
      expect(Buffer.isBuffer(value)).toBe(false);
    }
    const serialized = JSON.stringify(args.data);
    expect(serialized).not.toContain("audio");
    expect(serialized).not.toContain("buffer");
  });

  it("round-trips retry/self_check fields (failingPairs, nextStep, quotaState)", async () => {
    const retryRow = prismaRow({
      status: "retry",
      failingPairs: [{ id: "gate-03", pairText: "妈妈", tonePattern: "1+1" }],
      quotaState: "remaining:2",
    });
    mockPrisma.toneGateAttempt.create.mockResolvedValue(retryRow);
    const repository = new ScoringAttemptRepository();

    const saved = await repository.save({
      ...ATTEMPT,
      status: "retry",
      failingPairs: [{ id: "gate-03", pairText: "妈妈", tonePattern: "1+1" }],
      quotaState: "remaining:2",
    });

    expect(saved.status).toBe("retry");
    expect(saved.failingPairs).toEqual([{ id: "gate-03", pairText: "妈妈", tonePattern: "1+1" }]);
    expect(saved.quotaState).toBe("remaining:2");

    mockPrisma.toneGateAttempt.findUnique.mockResolvedValue(
      prismaRow({
        status: "self_check",
        failingPairs: null,
        nextStep: "self-check the first tone pair",
      }),
    );
    const mapped = await repository.findByIdempotencyKey("take-1");
    expect(mapped?.status).toBe("self_check");
    expect(mapped?.failingPairs).toEqual([]);
    expect(mapped?.nextStep).toBe("self-check the first tone pair");
  });

  it("finds the latest gate-mode attempt number, ignoring self_check rows", async () => {
    mockPrisma.toneGateAttempt.findFirst.mockResolvedValue({ attemptNumber: 3 });
    const repository = new ScoringAttemptRepository();

    await expect(repository.findLatestGateAttemptNumber("user:user-1")).resolves.toBe(3);
    expect(mockPrisma.toneGateAttempt.findFirst).toHaveBeenCalledWith({
      where: { ownerKey: "user:user-1", mode: "gate", status: { not: "self_check" } },
      orderBy: { attemptNumber: "desc" },
      select: { attemptNumber: true },
    });
  });

  it("returns null when no gate-mode attempt exists for the owner", async () => {
    mockPrisma.toneGateAttempt.findFirst.mockResolvedValue(null);
    const repository = new ScoringAttemptRepository();

    await expect(repository.findLatestGateAttemptNumber("guest")).resolves.toBeNull();
  });

  it("finds and maps all gate-mode rows of one attempt for an owner", async () => {
    mockPrisma.toneGateAttempt.findMany.mockResolvedValue([
      prismaRow({ mode: "gate", drillId: "gate-01", drillIndex: 0 }),
      prismaRow({ id: "row-2", mode: "gate", drillId: "gate-02", drillIndex: 1 }),
    ]);
    const repository = new ScoringAttemptRepository();

    const rows = await repository.findGateAttemptRows("user:user-1", 2);

    expect(mockPrisma.toneGateAttempt.findMany).toHaveBeenCalledWith({
      where: {
        ownerKey: "user:user-1",
        mode: "gate",
        attemptNumber: 2,
        status: { not: "self_check" },
      },
    });
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.drillId)).toEqual(["gate-01", "gate-02"]);
    expect(rows[0]?.verdict).toEqual(VERDICT);
  });

  it("recognises Prisma P2002 unique-constraint errors only", () => {
    expect(isUniqueConstraintError({ code: "P2002" })).toBe(true);
    expect(isUniqueConstraintError(Object.assign(new Error("dup"), { code: "P2002" }))).toBe(true);
    expect(isUniqueConstraintError({ code: "P2025" })).toBe(false);
    expect(isUniqueConstraintError(new Error("boom"))).toBe(false);
    expect(isUniqueConstraintError(null)).toBe(false);
    expect(isUniqueConstraintError(undefined)).toBe(false);
  });
});
