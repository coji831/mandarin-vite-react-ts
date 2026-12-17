/**
 * @file apps/backend/src/modules/speech-scoring/services/__tests__/ScoringIdempotencyService.test.ts
 * @description Unit tests for `ScoringIdempotencyService` (Epic 31 / Story
 * 31-3): produce-once + save, replay without a second produce, concurrent
 * duplicates single-flight, rejected produce not stored, unique-constraint
 * race re-read, owner mismatch conflict, and the response mapper.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import type { ToneScoreVerdict } from "@mandarin/shared-types";
import type { StoredScoringAttempt } from "../../types/index.js";
import { IdempotencyKeyConflictError } from "../scorer-errors.js";
import { ScoringIdempotencyService } from "../ScoringIdempotencyService.js";
import { toToneGateAttemptResponse } from "../attempt-response.js";
import type { ScoringAttemptRepository } from "../../repositories/ScoringAttemptRepository.js";

const VERDICT: ToneScoreVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā" },
    { index: 1, tone: 2, verdict: "pass", label: "má" },
  ],
  summary: "Both syllables matched.",
};

function makeAttempt(overrides: Partial<StoredScoringAttempt> = {}): StoredScoringAttempt {
  return {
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
    ...overrides,
  };
}

function makeRepository() {
  const rows = new Map<string, StoredScoringAttempt>();
  const repository = {
    rows,
    findByIdempotencyKey: vi.fn(async (key: string) => rows.get(key) ?? null),
    save: vi.fn(async (attempt: StoredScoringAttempt) => {
      if (rows.has(attempt.idempotencyKey)) {
        throw Object.assign(new Error("unique constraint"), { code: "P2002" });
      }
      rows.set(attempt.idempotencyKey, attempt);
      return attempt;
    }),
  };
  return repository;
}

describe("ScoringIdempotencyService", () => {
  let repository: ReturnType<typeof makeRepository>;
  let service: ScoringIdempotencyService;

  beforeEach(() => {
    repository = makeRepository();
    service = new ScoringIdempotencyService(repository as unknown as ScoringAttemptRepository);
  });

  it("first call produces once and stores the result", async () => {
    const attempt = makeAttempt();
    const produce = vi.fn(async () => attempt);

    const result = await service.execute("take-1", attempt.ownerKey, produce);

    expect(result).toEqual(attempt);
    expect(produce).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.rows.size).toBe(1);
  });

  it("replay with the same key returns the stored row and does not call produce again", async () => {
    const attempt = makeAttempt();
    const produce = vi.fn(async () => attempt);

    const first = await service.execute("take-1", attempt.ownerKey, produce);
    const second = await service.execute("take-1", attempt.ownerKey, produce);

    expect(second).toEqual(first);
    expect(produce).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.rows.size).toBe(1);
  });

  it("concurrent duplicates single-flight: one produce call, both resolve the same row", async () => {
    const attempt = makeAttempt();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const produce = vi.fn(async () => {
      await gate;
      return attempt;
    });

    const first = service.execute("take-1", attempt.ownerKey, produce);
    const second = service.execute("take-1", attempt.ownerKey, produce);
    release();
    const [a, b] = await Promise.all([first, second]);

    expect(produce).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.rows.size).toBe(1);
    expect(b).toEqual(a);
    expect(a).toEqual(attempt);
  });

  it("a rejected produce is not stored and a later call re-runs produce", async () => {
    const error = new Error("scorer down");
    const produce = vi
      .fn<() => Promise<StoredScoringAttempt>>()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(makeAttempt());

    await expect(service.execute("take-1", "user:user-1", produce)).rejects.toThrow("scorer down");
    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.rows.size).toBe(0);

    const retried = await service.execute("take-1", "user:user-1", produce);
    expect(retried).toEqual(makeAttempt());
    expect(produce).toHaveBeenCalledTimes(2);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.rows.size).toBe(1);
  });

  it("unique-constraint race on save re-reads and returns the stored row", async () => {
    const stored = makeAttempt({ idempotencyKey: "take-race" });
    repository.findByIdempotencyKey.mockResolvedValueOnce(null).mockResolvedValueOnce(stored);
    repository.save.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "P2002" }));
    const produce = vi.fn(async () => stored);

    const result = await service.execute("take-race", stored.ownerKey, produce);

    expect(result).toEqual(stored);
    expect(produce).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.findByIdempotencyKey).toHaveBeenCalledTimes(2);
  });

  it("unique-constraint race re-read of another owner's row throws IdempotencyKeyConflictError", async () => {
    const stored = makeAttempt({ idempotencyKey: "take-race", ownerKey: "user:someone-else" });
    repository.findByIdempotencyKey.mockResolvedValueOnce(null).mockResolvedValueOnce(stored);
    repository.save.mockRejectedValueOnce(Object.assign(new Error("dup"), { code: "P2002" }));
    const produce = vi.fn(async () => makeAttempt({ idempotencyKey: "take-race" }));

    await expect(service.execute("take-race", "user:user-1", produce)).rejects.toBeInstanceOf(
      IdempotencyKeyConflictError,
    );
    expect(produce).toHaveBeenCalledTimes(1);
  });

  it("initiator result bound to another owner throws IdempotencyKeyConflictError", async () => {
    const attempt = makeAttempt({ ownerKey: "user:someone-else" });
    const produce = vi.fn(async () => attempt);

    await expect(service.execute("take-1", "user:user-1", produce)).rejects.toBeInstanceOf(
      IdempotencyKeyConflictError,
    );
  });

  it("rethrows a non-unique save error", async () => {
    repository.save.mockRejectedValueOnce(new Error("db offline"));
    const produce = vi.fn(async () => makeAttempt());

    await expect(service.execute("take-1", "user:user-1", produce)).rejects.toThrow("db offline");
  });

  it("throws IdempotencyKeyConflictError when the stored key belongs to another owner", async () => {
    repository.rows.set("take-1", makeAttempt({ ownerKey: "user:someone-else" }));
    const produce = vi.fn(async () => makeAttempt());

    await expect(service.execute("take-1", "user:user-1", produce)).rejects.toBeInstanceOf(
      IdempotencyKeyConflictError,
    );
    expect(produce).not.toHaveBeenCalled();
  });

  it("throws IdempotencyKeyConflictError when a concurrent duplicate has another owner", async () => {
    const attempt = makeAttempt({ ownerKey: "user:someone-else" });
    const produce = vi.fn(async () => attempt);

    const first = service.execute("take-1", "user:someone-else", produce);
    const second = service.execute("take-1", "user:user-1", produce);

    await expect(first).resolves.toEqual(attempt);
    await expect(second).rejects.toBeInstanceOf(IdempotencyKeyConflictError);
    expect(produce).toHaveBeenCalledTimes(1);
  });
});

describe("toToneGateAttemptResponse", () => {
  it("maps in_progress and passed to { status, verdict } and omits a null quotaState", () => {
    expect(toToneGateAttemptResponse(makeAttempt())).toEqual({
      status: "in_progress",
      verdict: VERDICT,
    });
    expect(toToneGateAttemptResponse(makeAttempt({ status: "passed", quotaState: "ok" }))).toEqual({
      status: "passed",
      verdict: VERDICT,
      quotaState: "ok",
    });
  });

  it("maps retry with failingPairs and quotaState", () => {
    const failingPairs = [{ id: "gate-03", pairText: "妈妈", tonePattern: "1+1" }];
    expect(
      toToneGateAttemptResponse(
        makeAttempt({ status: "retry", failingPairs, quotaState: "remaining:2" }),
      ),
    ).toEqual({ status: "retry", verdict: VERDICT, failingPairs, quotaState: "remaining:2" });
  });

  it("maps self_check with nextStep and a nullable verdict", () => {
    const mapped = toToneGateAttemptResponse(
      makeAttempt({ status: "self_check", nextStep: "self-check", verdict: null as never }),
    );
    expect(mapped).toMatchObject({ status: "self_check", nextStep: "self-check" });
    expect(
      toToneGateAttemptResponse(makeAttempt({ status: "self_check", nextStep: null })),
    ).toEqual({
      status: "self_check",
      nextStep: "",
      verdict: VERDICT,
    });
  });
});
