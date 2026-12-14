/**
 * @file apps/backend/src/modules/grammar/nest/__tests__/grammar-nest.controller.test.ts
 * @description Unit tests for `GrammarNestController.list` (Story 28.7 —
 * Grammar HSK tagging and level filter).
 *
 * The service is MOCKED (no real DB) and the handler is called directly with
 * raw `@Query()` values, proving the controller's string→number coercion for
 * `hskLevel` / `phase` / `page` / `pageSize`, `search` trimming, and the
 * validation/error mapping. The `hskLevel` filter itself already exists — this
 * pins the query-param coercion path that the integration tests do not cover.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import { GrammarNestController } from "../grammar-nest.controller.js";
import { GrammarValidationError } from "../../types/grammar.js";

vi.mock("../../../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  })),
}));

describe("GrammarNestController.list", () => {
  let controller: GrammarNestController;
  let mockService: { listPatterns: ReturnType<typeof vi.fn> };

  const listResponse = {
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  };

  beforeEach(() => {
    mockService = { listPatterns: vi.fn().mockResolvedValue(listResponse) };
    controller = new GrammarNestController(mockService as never);
  });

  it("delegates with all params undefined for an empty query", async () => {
    const result = await controller.list({});

    expect(result).toEqual(listResponse);
    expect(mockService.listPatterns).toHaveBeenCalledWith({
      search: undefined,
      hskLevel: undefined,
      phase: undefined,
      page: undefined,
      pageSize: undefined,
    });
  });

  it('coerces hskLevel "1" to the numeric 1 and delegates', async () => {
    await controller.list({ hskLevel: "1" });

    expect(mockService.listPatterns).toHaveBeenCalledWith(expect.objectContaining({ hskLevel: 1 }));
    const arg = mockService.listPatterns.mock.calls[0][0] as { hskLevel: unknown };
    expect(typeof arg.hskLevel).toBe("number");
  });

  it('coerces hskLevel "2" to the numeric 2 and delegates', async () => {
    await controller.list({ hskLevel: "2" });

    expect(mockService.listPatterns).toHaveBeenCalledWith(expect.objectContaining({ hskLevel: 2 }));
    const arg = mockService.listPatterns.mock.calls[0][0] as { hskLevel: unknown };
    expect(typeof arg.hskLevel).toBe("number");
  });

  it("trims search and coerces phase/page/pageSize to numbers", async () => {
    await controller.list({
      search: "  disposal  ",
      phase: "2",
      page: "3",
      pageSize: "50",
    });

    expect(mockService.listPatterns).toHaveBeenCalledWith({
      search: "disposal",
      hskLevel: undefined,
      phase: 2,
      page: 3,
      pageSize: 50,
    });
  });

  it("maps GrammarValidationError to BadRequestException", async () => {
    mockService.listPatterns.mockRejectedValue(new GrammarValidationError());

    await expect(controller.list({ hskLevel: "9" })).rejects.toBeInstanceOf(BadRequestException);
  });

  it("maps unexpected errors to InternalServerErrorException", async () => {
    mockService.listPatterns.mockRejectedValue(new Error("db down"));

    await expect(controller.list({})).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
