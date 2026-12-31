// @vitest-environment node
/**
 * @file features/focus/services/__tests__/focusService.test.ts
 * @description Story 51-1: the focus service calls `ROUTE_PATTERNS.preferencesFocus` and unwraps the envelope.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const client = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));

vi.mock("shared/api", () => ({ apiClient: client }));

import { fetchFocus, putFocus } from "../focusService";

describe("focusService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchFocus reads the envelope from GET /v1/preferences/focus", async () => {
    client.get.mockResolvedValue({ data: { success: true, data: { focus: "hsk" } } });
    expect(await fetchFocus()).toBe("hsk");
    expect(client.get).toHaveBeenCalledWith("/v1/preferences/focus");
  });

  it("putFocus sends { focus } to PUT /v1/preferences/focus and returns the stored value", async () => {
    client.put.mockResolvedValue({ data: { success: true, data: { focus: "everyday" } } });
    expect(await putFocus("everyday")).toBe("everyday");
    expect(client.put).toHaveBeenCalledWith("/v1/preferences/focus", { focus: "everyday" });
  });
});
