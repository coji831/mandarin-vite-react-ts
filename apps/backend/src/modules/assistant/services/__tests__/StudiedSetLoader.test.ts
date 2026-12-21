/**
 * @file apps/backend/src/modules/assistant/services/__tests__/StudiedSetLoader.test.ts
 * @description Unit tests for the Epic 44 per-user studied-set loader (Story 44-01). The study-row source is an
 *   injected fake, so no database is touched and no apiClient is involved. Covers the getStudiedSet output for a
 *   registered learner, the cold-start empty set, the guest short-circuit (no read), blank identifiers, and read
 *   failures propagating from the source.
 */
import { describe, expect, it, vi } from "vitest";
import type { LearnerStudyRow } from "../../types/learner-context.js";
import { StudiedSetLoader } from "../StudiedSetLoader.js";

function studyRowSourceMock() {
  return { listStudyRows: vi.fn<(userId: string) => Promise<readonly LearnerStudyRow[]>>() };
}

describe("StudiedSetLoader (Story 44-01)", () => {
  it("returns the getStudiedSet keys for the learner's rows with studyCount > 0", async () => {
    const source = studyRowSourceMock();
    source.listStudyRows.mockResolvedValue([
      { itemType: "word", itemId: "w-1", studyCount: 2 },
      { itemType: "character", itemId: "c-9", studyCount: 1 },
      { itemType: "word", itemId: "w-unseen", studyCount: 0 },
    ]);

    const studied = await new StudiedSetLoader(source).load({ userId: "user-1" });

    expect(source.listStudyRows).toHaveBeenCalledWith("user-1");
    expect([...studied].sort()).toEqual(["character:c-9", "word:w-1"]);
  });

  it("returns an empty set for a registered learner with no study rows (cold start)", async () => {
    const source = studyRowSourceMock();
    source.listStudyRows.mockResolvedValue([]);

    const studied = await new StudiedSetLoader(source).load({ userId: "user-1" });

    expect(studied.size).toBe(0);
  });

  it("returns an empty set for a guest without reading study rows", async () => {
    const source = studyRowSourceMock();

    const studied = await new StudiedSetLoader(source).load({ guestKey: "abcdef0123456789" });

    expect(studied.size).toBe(0);
    expect(source.listStudyRows).not.toHaveBeenCalled();
  });

  it("rejects a blank userId without reading study rows", async () => {
    const source = studyRowSourceMock();

    await expect(new StudiedSetLoader(source).load({ userId: "   " })).rejects.toThrow(
      "Failed to load studied set: userId must be non-empty",
    );
    expect(source.listStudyRows).not.toHaveBeenCalled();
  });

  it("rejects a blank guestKey without reading study rows", async () => {
    const source = studyRowSourceMock();

    await expect(new StudiedSetLoader(source).load({ guestKey: "" })).rejects.toThrow(
      "Failed to load studied set: guestKey must be non-empty",
    );
    expect(source.listStudyRows).not.toHaveBeenCalled();
  });

  it("propagates a study-row read failure from the source", async () => {
    const source = studyRowSourceMock();
    source.listStudyRows.mockRejectedValue(new Error("Failed to load learner study rows"));

    await expect(new StudiedSetLoader(source).load({ userId: "user-1" })).rejects.toThrow(
      "Failed to load learner study rows",
    );
  });
});
