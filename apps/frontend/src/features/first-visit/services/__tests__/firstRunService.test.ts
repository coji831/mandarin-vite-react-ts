/**
 * @file features/first-visit/services/__tests__/firstRunService.test.ts
 * @description Story 52-2: the first-run service sends `{ step, skipped }` to `ROUTE_PATTERNS.preferencesFirstRun` and
 *   returns the stored state.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ put: vi.fn() }));

vi.mock("shared/api", () => ({ apiClient: client }));

import { putFirstRunSkip } from "../firstRunService";

describe("firstRunService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("putFirstRunSkip sends the step and skipped flag and returns the stored state", async () => {
    client.put.mockResolvedValue({ data: { startSkipped: true, toneCheckSkipped: false } });

    const state = await putFirstRunSkip("start", true);

    expect(client.put).toHaveBeenCalledWith("/v1/preferences/first-run", {
      step: "start",
      skipped: true,
    });
    expect(state).toEqual({ startSkipped: true, toneCheckSkipped: false });
  });
});
