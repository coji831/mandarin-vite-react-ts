/**
 * @file apps/backend/src/modules/ai/__tests__/ai-outcome-writer.test.ts
 * @description Unit tests for `AICallLogWriter.recordOutcome` + the outcome
 *   patch Zod schema (Epic 34 / Story 34-9): valid patch → repository update
 *   with `outcomeAt = now`, schema rejections (invalid union member, non-boolean
 *   flags, unknown keys) never touch the repository, unknown call id is a no-op
 *   + warn, and repository failures are logged and swallowed.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const { warnMock, errorMock } = vi.hoisted(() => ({ warnMock: vi.fn(), errorMock: vi.fn() }));

vi.mock("../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: warnMock,
    error: errorMock,
    debug: vi.fn(),
  })),
}));

import { AICallLogWriter } from "../services/ai-call-log-writer.service.js";
import { parseAIOutcomePatch } from "../schemas/ai-outcome-patch.schema.js";
import { InMemoryQuotaCounterStore } from "../services/quota-counter.store.js";
import type { AICallLogRepository } from "../repositories/ai-call-log.repository.js";
import type { AIOutcomePatch } from "../types/ai-call-log.js";

const NOW = new Date("2026-12-18T12:00:00.000Z");
const HANDLE = { id: "row-1", createdAt: "2026-12-18T10:00:00.000Z" };

describe("parseAIOutcomePatch (Story 34-9)", () => {
  it("accepts each closed outcome union member with optional booleans", () => {
    for (const outcome of ["accepted", "rejected", "low_confidence", "redirect", "abandoned"]) {
      const parsed = parseAIOutcomePatch({ outcome });
      expect(parsed.success).toBe(true);
    }
    const withFlags = parseAIOutcomePatch({
      outcome: "redirect",
      retrievalHit: false,
      lowConfidence: true,
      redirect: true,
    });
    expect(withFlags).toEqual({
      success: true,
      data: {
        outcome: "redirect",
        retrievalHit: false,
        lowConfidence: true,
        redirect: true,
      },
    });
  });

  it("rejects an unknown outcome, non-boolean flags and unknown keys", () => {
    expect(parseAIOutcomePatch({ outcome: "maybe" }).success).toBe(false);
    expect(parseAIOutcomePatch({ outcome: "accepted", retrievalHit: "yes" }).success).toBe(false);
    expect(parseAIOutcomePatch({ outcome: "accepted", lowConfidence: 1 }).success).toBe(false);
    expect(parseAIOutcomePatch({ outcome: "accepted", extra: true }).success).toBe(false);
    expect(parseAIOutcomePatch(null).success).toBe(false);
    expect(parseAIOutcomePatch({}).success).toBe(false);
  });
});

describe("AICallLogWriter.recordOutcome (Story 34-9)", () => {
  let updateOutcome: ReturnType<typeof vi.fn>;
  let writer: AICallLogWriter;

  beforeEach(() => {
    warnMock.mockReset();
    errorMock.mockReset();
    updateOutcome = vi.fn().mockResolvedValue(1);
    const repository = {
      insert: vi.fn(),
      updateOutcome,
    } as unknown as AICallLogRepository;
    writer = new AICallLogWriter(repository, new InMemoryQuotaCounterStore(), {
      now: () => NOW,
    });
  });

  it("updates the row with the validated patch and outcomeAt = now", async () => {
    const patch: AIOutcomePatch = {
      outcome: "accepted",
      retrievalHit: true,
      lowConfidence: false,
      redirect: false,
    };

    await writer.recordOutcome(HANDLE, patch);

    expect(updateOutcome).toHaveBeenCalledTimes(1);
    expect(updateOutcome).toHaveBeenCalledWith(HANDLE, patch, NOW);
    expect(warnMock).not.toHaveBeenCalled();
  });

  it("is a no-op + warn when the call id matches no row", async () => {
    updateOutcome.mockResolvedValue(0);

    await writer.recordOutcome(HANDLE, { outcome: "abandoned" });

    expect(warnMock).toHaveBeenCalledTimes(1);
    expect(String(warnMock.mock.calls[0][0])).toContain("matched no AICallLog row");
  });

  it("rejects an invalid patch before touching the repository", async () => {
    await writer.recordOutcome(HANDLE, { outcome: "nope" } as unknown as AIOutcomePatch);
    await writer.recordOutcome(HANDLE, {
      outcome: "accepted",
      surprise: true,
    } as unknown as AIOutcomePatch);

    expect(updateOutcome).not.toHaveBeenCalled();
    expect(warnMock).toHaveBeenCalledTimes(2);
  });

  it("swallows a repository failure and logs an error", async () => {
    updateOutcome.mockRejectedValue(new Error("db down"));

    await expect(writer.recordOutcome(HANDLE, { outcome: "rejected" })).resolves.toBeUndefined();

    expect(errorMock).toHaveBeenCalledTimes(1);
  });
});
