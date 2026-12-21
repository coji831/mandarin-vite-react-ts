/**
 * @file apps/backend/src/modules/assistant/services/__tests__/nudge-preference.test.ts
 * @description Story 46-1 AC2: the store-backed nudge sources, the preference service and the timezone check. A
 *   missing row means opted out with no timezone.
 */
import { describe, it, expect, vi } from "vitest";
import { StoreLearnerTimeZoneSource, StoreNudgeOptInSource } from "../nudge-sources.js";
import { NudgePreferenceService } from "../NudgePreferenceService.js";
import { isValidIanaTimeZone, type NudgePreferenceStore } from "../../types/nudge-preference.js";

function storeOf(row: { optedIn: boolean; timeZone: string | null } | null): NudgePreferenceStore {
  return {
    find: vi.fn().mockResolvedValue(row),
    upsert: vi.fn().mockImplementation(async (_id, change) => ({
      optedIn: change.optedIn,
      timeZone: change.timeZone ?? row?.timeZone ?? null,
    })),
  };
}

describe("store-backed nudge sources", () => {
  it("treats a missing row as opted out with no timezone", async () => {
    const store = storeOf(null);
    expect(await new StoreNudgeOptInSource(store).isOptedIn("u1")).toBe(false);
    expect(await new StoreLearnerTimeZoneSource(store).timeZoneOf("u1")).toBeNull();
  });

  it("reads opt-in and timezone from the stored row", async () => {
    const store = storeOf({ optedIn: true, timeZone: "Asia/Ho_Chi_Minh" });
    expect(await new StoreNudgeOptInSource(store).isOptedIn("u1")).toBe(true);
    expect(await new StoreLearnerTimeZoneSource(store).timeZoneOf("u1")).toBe("Asia/Ho_Chi_Minh");
  });

  it("reports a row that opted out, or has a null zone, as such", async () => {
    const store = storeOf({ optedIn: false, timeZone: null });
    expect(await new StoreNudgeOptInSource(store).isOptedIn("u1")).toBe(false);
    expect(await new StoreLearnerTimeZoneSource(store).timeZoneOf("u1")).toBeNull();
  });
});

describe("NudgePreferenceService", () => {
  it("returns the default opted-out preference when no row exists", async () => {
    expect(await new NudgePreferenceService(storeOf(null)).get("u1")).toEqual({
      optedIn: false,
      timeZone: null,
    });
  });

  it("saves through the store and returns what is stored", async () => {
    const store = storeOf(null);
    const saved = await new NudgePreferenceService(store).set("u1", {
      optedIn: true,
      timeZone: "Europe/London",
    });
    expect(store.upsert).toHaveBeenCalledWith("u1", { optedIn: true, timeZone: "Europe/London" });
    expect(saved).toEqual({ optedIn: true, timeZone: "Europe/London" });
  });

  it("rejects an empty user id so no guest-keyed row can exist", async () => {
    const service = new NudgePreferenceService(storeOf(null));
    await expect(service.get("")).rejects.toThrow("Failed to access nudge preference");
    await expect(service.set("", { optedIn: true })).rejects.toThrow(
      "Failed to access nudge preference",
    );
  });
});

describe("isValidIanaTimeZone", () => {
  it.each(["Asia/Ho_Chi_Minh", "America/Argentina/Buenos_Aires", "UTC", "Europe/London"])(
    "accepts %s",
    (zone) => {
      expect(isValidIanaTimeZone(zone)).toBe(true);
    },
  );

  it.each(["", "Mars/Olympus", "not a zone", "../etc", "Asia/", "A".repeat(65), "+05:00"])(
    "rejects %j",
    (zone) => {
      expect(isValidIanaTimeZone(zone)).toBe(false);
    },
  );
});
