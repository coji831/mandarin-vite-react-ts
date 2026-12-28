/**
 * @file features/session/services/__tests__/sessionRunService.test.ts
 * @description Story 51-9: the saved-run service calls `ROUTE_PATTERNS.sessionRun` and unwraps the `{ success, data }`
 *   envelope; a DELETE clears the row.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), delete: vi.fn() }));

vi.mock("shared/api", () => ({ apiClient: client }));

import { clearSavedRun, fetchSavedRun, saveRunPosition } from "../sessionRunService";

const RUN = { itemIndex: 2, step: "read", updatedAt: "2026-12-27T10:00:00.000Z" };

describe("sessionRunService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchSavedRun reads the run from GET /v1/session/run", async () => {
    client.get.mockResolvedValue({ data: { success: true, data: { run: RUN } } });
    expect(await fetchSavedRun()).toEqual(RUN);
    expect(client.get).toHaveBeenCalledWith("/v1/session/run");
  });

  it("fetchSavedRun returns null when nothing is saved", async () => {
    client.get.mockResolvedValue({ data: { success: true, data: { run: null } } });
    expect(await fetchSavedRun()).toBeNull();
  });

  it("saveRunPosition sends the position to PUT /v1/session/run", async () => {
    client.put.mockResolvedValue({ data: { success: true, data: { run: RUN } } });
    expect(await saveRunPosition({ itemIndex: 2, step: "read", state: null as never })).toEqual(
      RUN,
    );
    expect(client.put).toHaveBeenCalledWith("/v1/session/run", {
      itemIndex: 2,
      step: "read",
      state: null,
    });
  });

  it("clearSavedRun deletes the row at DELETE /v1/session/run", async () => {
    client.delete.mockResolvedValue({ data: { success: true, data: { run: null } } });
    await clearSavedRun();
    expect(client.delete).toHaveBeenCalledWith("/v1/session/run");
  });
});
