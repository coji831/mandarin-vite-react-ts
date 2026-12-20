/**
 * @file apps/backend/src/modules/tone-gate/__tests__/tone-gate-config.test.ts
 * @description Unit + contract tests for Epic 29 / Story 29.2:
 *   - `GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS = 16` (owner-approved) and
 *     the six existing phase-gate constants unchanged;
 *   - `PhaseGate.toneGatePassed` defaults to `false` and `toneGatePassedAt` is
 *     nullable (schema + hand-written additive migration);
 *   - the shared `PhaseGate` type gains the optional additive fields and
 *     `isPhaseGate` stays unchanged;
 *   - no existing write path accepts a client-supplied `toneGatePassed`.
 */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PhaseGate } from "@mandarin/shared-types";
import { isPhaseGate } from "@mandarin/shared-types";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";

vi.mock("../../../shared/infrastructure/database/client.js", () => ({
  prisma: {},
}));

const { ProgressionService } = await import("../../progression/services/ProgressionService.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SCHEMA_PATH = path.join(BACKEND_ROOT, "prisma/schema.prisma");
const MIGRATION_PATH = path.join(
  BACKEND_ROOT,
  "prisma/migrations/20261214122000_add_tone_gate_passed/migration.sql",
);
const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
const migration = fs.readFileSync(MIGRATION_PATH, "utf-8");

function phaseGateModelBlock(): string {
  const start = schema.indexOf("model PhaseGate {");
  expect(start).toBeGreaterThanOrEqual(0);
  const end = schema.indexOf("\n}", start);
  return schema.slice(start, end);
}

function baseGate(): PhaseGate {
  return {
    id: "gate-1",
    currentPhase: 1,
    phase1Passed: false,
    phase2Passed: false,
    phase3Passed: false,
    phase4Unlocked: false,
    qualificationScore: null,
    placedPhase: null,
    phase1Retention: null,
    phase2Retention: null,
    phase3Retention: null,
    gateCriteria: null,
    createdAt: "2026-12-14T00:00:00.000Z",
    updatedAt: "2026-12-14T00:00:00.000Z",
  };
}

describe("tone-gate thresholds (Story 29.2)", () => {
  it("records TONE_GATE_MIN_CORRECT_PAIRS = 16 (16 of 20 = 80%)", () => {
    expect(GATE_THRESHOLDS.TONE_GATE_MIN_CORRECT_PAIRS).toBe(16);
    expect(Object.keys(GATE_THRESHOLDS)).toHaveLength(8);
  });

  it("keeps the six existing phase-gate constants unchanged", () => {
    expect(GATE_THRESHOLDS.IME_SIMULATOR_MIN_SCORE).toBe(20);
    expect(GATE_THRESHOLDS.CHARACTER_COUNT_MINIMUM).toBe(500);
    expect(GATE_THRESHOLDS.COMPREHENSION_QUIZ_MIN_SCORE).toBe(0.6);
    expect(GATE_THRESHOLDS.COMPREHENSION_KNOWN_WORD_RATIO).toBe(0.9);
    expect(GATE_THRESHOLDS.COMPREHENSION_QUESTION_COUNT).toBe(5);
    expect(GATE_THRESHOLDS.QUALIFICATION_QUIZ_QUESTION_COUNT).toBe(5);
  });

  it("declares the tone-gate threshold only in gate-thresholds.ts (single threshold home)", () => {
    const source = fs.readFileSync(
      path.join(BACKEND_ROOT, "src/config/gate-thresholds.ts"),
      "utf-8",
    );
    expect(source.match(/TONE_GATE_MIN_CORRECT_PAIRS/g)).toHaveLength(1);
  });
});

describe("PhaseGate tone-gate fields (Story 29.2)", () => {
  it("adds toneGatePassed Boolean @default(false) and toneGatePassedAt DateTime? to PhaseGate", () => {
    const block = phaseGateModelBlock();
    expect(block).toMatch(/toneGatePassed\s+Boolean\s+@default\(false\)/);
    expect(block).toMatch(/toneGatePassedAt\s+DateTime\?/);
  });

  it("delivers the fields through one additive hand-written migration with a reversal", () => {
    expect(migration).toContain("ADDITIVE-ONLY");
    expect(migration).toContain('ADD COLUMN "toneGatePassed" BOOLEAN NOT NULL DEFAULT false');
    expect(migration).toContain('ADD COLUMN "toneGatePassedAt" TIMESTAMP(3)');
    expect(migration).not.toMatch(/DROP TABLE|DROP COLUMN "phase/i);
    expect(migration).toContain('DROP COLUMN "toneGatePassedAt"');
    expect(migration).toContain('DROP COLUMN "toneGatePassed"');
  });

  it("never writes a client-supplied toneGatePassed through the existing phase-gate update path", async () => {
    const updatePhaseGate = vi.fn().mockResolvedValue({ ...baseGate(), currentPhase: 2 });
    const service = new ProgressionService({
      updatePhaseGate,
    } as unknown as ConstructorParameters<typeof ProgressionService>[0]);

    await service.updatePhaseGate("user-1", {
      phase: 1,
      passed: true,
      gateCriteria: "quiz",
      toneGatePassed: true,
      toneGatePassedAt: "2026-12-14T00:00:00.000Z",
    } as unknown as { phase: number; passed: boolean; gateCriteria?: string });

    expect(updatePhaseGate).toHaveBeenCalledWith("user-1", {
      gateCriteria: "quiz",
      phase1Passed: true,
      currentPhase: 2,
    });
    const written = updatePhaseGate.mock.calls[0][1] as Record<string, unknown>;
    expect(written).not.toHaveProperty("toneGatePassed");
    expect(written).not.toHaveProperty("toneGatePassedAt");
  });
});

describe("shared PhaseGate type alignment (Story 29.2)", () => {
  it("accepts the legacy shape without the optional fields (no fixture churn)", () => {
    const gate = baseGate();
    expect(isPhaseGate(gate)).toBe(true);
    expect(gate.track).toBeUndefined();
    expect(gate.toneGatePassed).toBeUndefined();
    expect(gate.toneGatePassedAt).toBeUndefined();
  });

  it("accepts the additive track and tone-gate fields while isPhaseGate is unchanged", () => {
    const gate: PhaseGate = {
      ...baseGate(),
      track: "standard_hsk",
      toneGatePassed: true,
      toneGatePassedAt: "2026-12-14T00:00:00.000Z",
    };
    expect(isPhaseGate(gate)).toBe(true);
    expect(
      isPhaseGate({ ...gate, track: null, toneGatePassed: false, toneGatePassedAt: null }),
    ).toBe(true);
    expect(isPhaseGate({ id: "guest-unlocked", toneGatePassed: true })).toBe(false);
  });
});
