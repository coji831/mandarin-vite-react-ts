/**
 * @file apps/backend/tests/integration/preference-repositories.test.ts
 * @description The four preference stores against a real database: what is written is what is read, a
 *   write leaves the other columns alone, and a database failure is reported by name. Replaces four
 *   test files that faked Prisma and checked the query it was given.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { NudgePreferenceRepository } from "../../src/modules/assistant/repositories/NudgePreferenceRepository.js";
import { FirstRunPreferenceRepository } from "../../src/modules/preferences/repositories/FirstRunPreferenceRepository.js";
import { FocusPreferenceRepository } from "../../src/modules/preferences/repositories/FocusPreferenceRepository.js";
import { ScriptPreferenceRepository } from "../../src/modules/preferences/repositories/ScriptPreferenceRepository.js";

const SKIPPED_AT = new Date("2026-12-28T10:00:00.000Z");
/** Postgres rejects a NUL byte, so this makes a read fail. */
const BAD_ID = "\u0000";

describe("preference repositories", () => {
  const userId = randomUUID();
  const focus = new FocusPreferenceRepository();
  const script = new ScriptPreferenceRepository();
  const firstRun = new FirstRunPreferenceRepository();
  const nudge = new NudgePreferenceRepository();

  beforeAll(async () => {
    await prisma.user.create({
      data: { id: userId, email: `${userId}@example.invalid`, passwordHash: "x" },
    });
  });

  afterAll(async () => {
    await prisma.nudgePreference.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
  });

  it("reads nothing stored for a new learner and for a learner that does not exist", async () => {
    for (const id of [userId, randomUUID()]) {
      expect(await focus.find(id)).toBeNull();
      expect(await script.find(id)).toBeNull();
      expect(await firstRun.find(id)).toEqual({ startSkippedAt: null, toneCheckSkippedAt: null });
      expect(await nudge.find(id)).toBeNull();
    }
  });

  it("sets and clears one skip without touching the other", async () => {
    await firstRun.setSkip(userId, "start", SKIPPED_AT);
    await firstRun.setSkip(userId, "toneCheck", SKIPPED_AT);
    await firstRun.setSkip(userId, "toneCheck", null);
    expect(await firstRun.find(userId)).toEqual({
      startSkippedAt: SKIPPED_AT,
      toneCheckSkippedAt: null,
    });
  });

  it("saving a focus clears the start skip and keeps the listening skip", async () => {
    await firstRun.setSkip(userId, "start", SKIPPED_AT);
    await firstRun.setSkip(userId, "toneCheck", SKIPPED_AT);
    await focus.save(userId, "everyday");
    expect(await focus.find(userId)).toBe("everyday");
    expect(await firstRun.find(userId)).toEqual({
      startSkippedAt: null,
      toneCheckSkippedAt: SKIPPED_AT,
    });
  });

  it("saves the script", async () => {
    await script.save(userId, "traditional");
    expect(await script.find(userId)).toBe("traditional");
  });

  it("keeps the stored time zone when none is sent, and clears it with null", async () => {
    expect(await nudge.upsert(userId, { optedIn: true })).toEqual({
      optedIn: true,
      timeZone: null,
    });
    await nudge.upsert(userId, { optedIn: true, timeZone: "Asia/Tokyo" });
    expect(await nudge.upsert(userId, { optedIn: false })).toEqual({
      optedIn: false,
      timeZone: "Asia/Tokyo",
    });
    expect(await nudge.upsert(userId, { optedIn: false, timeZone: null })).toEqual({
      optedIn: false,
      timeZone: null,
    });
  });

  it("names the failure", async () => {
    const nobody = randomUUID();
    await expect(focus.find(BAD_ID)).rejects.toThrow("Failed to load focus preference");
    await expect(script.find(BAD_ID)).rejects.toThrow("Failed to load script preference");
    await expect(firstRun.find(BAD_ID)).rejects.toThrow("Failed to load first-run preference");
    await expect(nudge.find(BAD_ID)).rejects.toThrow("Failed to load nudge preference");
    await expect(focus.save(nobody, "hsk")).rejects.toThrow("Failed to save focus preference");
    await expect(script.save(nobody, "simplified")).rejects.toThrow(
      "Failed to save script preference",
    );
    await expect(firstRun.setSkip(nobody, "start", SKIPPED_AT)).rejects.toThrow(
      "Failed to save first-run preference",
    );
    await expect(nudge.upsert(nobody, { optedIn: true })).rejects.toThrow(
      "Failed to save nudge preference",
    );
  });
});
