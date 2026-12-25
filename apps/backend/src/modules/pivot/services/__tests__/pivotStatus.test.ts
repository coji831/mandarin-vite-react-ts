/**
 * @file apps/backend/src/modules/pivot/services/__tests__/pivotStatus.test.ts
 * @description Unit tests for the pivot status and readiness diagnostic (Epic 40 / Story 40-5).
 * Ports are in-memory fakes. The 120-day case pins the clock with fake timers and proves
 * that an unchanged learner keeps the same `pivoted` value on every simulated day.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  PivotStatusService,
  computeDependencyRatio,
  countHomophoneClusters,
  createPivotStatusService,
  toPivotTrack,
  READINESS_WINDOW_DAYS,
  type PivotStatusPorts,
} from "../pivotStatus.js";
import type { SpokenMasteryRow } from "../pivotPredicate.js";
import { GATE_THRESHOLDS } from "../../../../config/gate-thresholds.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A row that `isMastered` counts: a long-stability, multi-session production record. */
const MASTERED_ROW: SpokenMasteryRow = {
  skillDimension: "audio_spoken",
  stabilityDays: 365,
  productionSuccessCount: 10,
  productionSessionCount: 10,
};

/** A row `isMastered` does not count. */
const UNMASTERED_ROW: SpokenMasteryRow = {
  skillDimension: "audio_spoken",
  stabilityDays: 0,
  productionSuccessCount: 0,
  productionSessionCount: 0,
};

function masteredRows(count: number, extraUnmastered = 0): SpokenMasteryRow[] {
  return [
    ...Array.from({ length: count }, () => ({ ...MASTERED_ROW })),
    ...Array.from({ length: extraUnmastered }, () => ({ ...UNMASTERED_ROW })),
  ];
}

function makePorts(
  overrides: Partial<{
    track: "fast_casual" | "standard_hsk" | null;
    acknowledged: boolean;
    rows: SpokenMasteryRow[];
    revealTaps: number;
    tokensOpened: number;
    wrongSyllables: string[];
    now: Date;
    flagOn: boolean;
  }> = {},
) {
  const ports = {
    findGate: vi.fn(async () => ({
      track: overrides.track === undefined ? "fast_casual" : overrides.track,
      acknowledged: overrides.acknowledged ?? true,
    })),
    findSpokenRows: vi.fn(async () => overrides.rows ?? masteredRows(0)),
    countRevealTapsSince: vi.fn(async () => overrides.revealTaps ?? 0),
    sumReaderTokensSince: vi.fn(async () => overrides.tokensOpened ?? 0),
    listWrongCandidatesSince: vi.fn(async () =>
      (overrides.wrongSyllables ?? []).map((syllable) => ({ syllable })),
    ),
    now: vi.fn(() => overrides.now ?? new Date("2026-12-20T00:00:00Z")),
  };
  const releaseFlags = {
    isEnabled: vi.fn(
      async (_flagKey: string, _actor: { userId: string | null }) => overrides.flagOn ?? true,
    ),
  };
  return {
    ports,
    releaseFlags,
    service: new PivotStatusService(ports as PivotStatusPorts, releaseFlags),
  };
}

describe("pivot status — the pivot flag (Epic 40 / Story 40-5 AC1)", () => {
  it("fast_casual at the threshold is pivoted; one below is not (299/300 boundary)", async () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    const below = makePorts({ rows: masteredRows(threshold - 1) }).service;
    const at = makePorts({ rows: masteredRows(threshold) }).service;

    expect(await below.isPivotReached("user-1")).toBe(false);
    expect(await at.isPivotReached("user-1")).toBe(true);
  });

  it("only the fast_casual track can pivot, whatever the mastered count", async () => {
    const rows = masteredRows(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN + 50);

    expect(await makePorts({ track: "standard_hsk", rows }).service.isPivotReached("u")).toBe(
      false,
    );
    expect(await makePorts({ track: null, rows }).service.isPivotReached("u")).toBe(false);
  });

  it("counts only mastered audio_spoken rows (unmastered rows never count)", async () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    const { service } = makePorts({ rows: masteredRows(threshold - 1, 40) });

    const status = await service.getStatus("user-1");

    expect(status.masteredSpoken).toBe(threshold - 1);
    expect(status.pivoted).toBe(false);
  });

  it("a guest (no userId) is never pivoted and no port is read", async () => {
    const { ports, service } = makePorts({ rows: masteredRows(999) });

    expect(await service.isPivotReached(undefined)).toBe(false);
    expect(await service.isPivotReached(null)).toBe(false);
    expect(ports.findGate).not.toHaveBeenCalled();
    expect(ports.findSpokenRows).not.toHaveBeenCalled();
  });

  it("the guest status is the empty status with the threshold", async () => {
    const { ports, service } = makePorts({ rows: masteredRows(999) });

    await expect(service.getStatus(undefined)).resolves.toEqual({
      pivoted: false,
      eligible: false,
      acknowledged: false,
      track: null,
      masteredSpoken: 0,
      threshold: GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
      readiness: { dependencyRatio: null, homophoneClusters: 0 },
    });
    expect(ports.countRevealTapsSince).not.toHaveBeenCalled();
  });

  it("readiness is taps over tokens opened, and distinct wrong syllables (Story 40-5)", async () => {
    const { service } = makePorts({
      revealTaps: 5,
      tokensOpened: 100,
      wrongSyllables: ["hao", "hao", "ma"],
    });

    const status = await service.getStatus("user-1");

    expect(status.readiness).toEqual({ dependencyRatio: 0.05, homophoneClusters: 2 });
  });

  it("the status carries the track, the mastered count and the threshold", async () => {
    const { service } = makePorts({ rows: masteredRows(7) });

    const status = await service.getStatus("user-1");

    expect(status).toMatchObject({
      pivoted: false,
      track: "fast_casual",
      masteredSpoken: 7,
      threshold: GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
    });
  });
});

describe("pivot status — preview acknowledgment gate (Epic 40 / Story 40-6)", () => {
  it("eligible but not acknowledged: pivoted is false, eligible is true, the reader stays pre-pivot", async () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    const { service } = makePorts({ rows: masteredRows(threshold), acknowledged: false });

    const status = await service.getStatus("user-1");

    expect(status).toMatchObject({ pivoted: false, eligible: true, acknowledged: false });
    expect(await service.isPivotReached("user-1")).toBe(false);
  });

  it("the reader signal switches only after acknowledgment (eligible before, pivoted after)", async () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    let acknowledged = false;
    const ports = {
      findGate: vi.fn(async () => ({ track: "fast_casual" as const, acknowledged })),
      findSpokenRows: vi.fn(async () => masteredRows(threshold)),
      countRevealTapsSince: vi.fn(async () => 0),
      sumReaderTokensSince: vi.fn(async () => 0),
      listWrongCandidatesSince: vi.fn(async () => []),
      now: vi.fn(() => new Date("2026-12-20T00:00:00Z")),
    };
    const service = new PivotStatusService(ports as PivotStatusPorts, {
      isEnabled: async () => true,
    });
    // The reader's PivotSignal is a thin wrapper over the same `isPivotReached` read.
    const readerSignal = { isPivotReached: (userId: string) => service.isPivotReached(userId) };

    expect((await service.getStatus("user-1")).eligible).toBe(true);
    expect(await readerSignal.isPivotReached("user-1")).toBe(false);

    acknowledged = true;

    expect((await service.getStatus("user-1")).pivoted).toBe(true);
    expect(await readerSignal.isPivotReached("user-1")).toBe(true);
  });

  it("an unacknowledged learner stays not pivoted across 120 simulated days", async () => {
    vi.useFakeTimers();
    try {
      const start = new Date("2026-02-01T00:00:00Z");
      const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
      const { service } = makePorts({ rows: masteredRows(threshold), acknowledged: false });

      for (let day = 0; day <= 120; day += 1) {
        vi.setSystemTime(new Date(start.getTime() + day * MS_PER_DAY));
        const status = await service.getStatus("user-1");
        expect(status.pivoted).toBe(false);
        expect(status.eligible).toBe(true);
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("pivot status — calendar independence (Epic 40 / Story 40-5 AC1 and Rule 7)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("an unchanged learner keeps the same status across 120 simulated days", async () => {
    const start = new Date("2026-01-01T00:00:00Z");
    vi.setSystemTime(start);
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    const { service } = makePorts({ rows: masteredRows(threshold), revealTaps: 4 });

    const first = await service.getStatus("user-1");
    const pivotedDays: boolean[] = [];
    for (let day = 1; day <= 120; day += 1) {
      vi.setSystemTime(new Date(start.getTime() + day * MS_PER_DAY));
      const status = await service.getStatus("user-1");
      pivotedDays.push(status.pivoted);
      expect(status.masteredSpoken).toBe(first.masteredSpoken);
      expect(status.track).toBe(first.track);
    }

    expect(first.pivoted).toBe(true);
    expect(pivotedDays.every((value) => value === first.pivoted)).toBe(true);
  });

  it("the pivot flag does not change with time alone for a learner below the threshold", async () => {
    const start = new Date("2026-03-01T00:00:00Z");
    vi.setSystemTime(start);
    const { service } = makePorts({ rows: masteredRows(12) });

    const before = await service.isPivotReached("user-1");
    vi.setSystemTime(new Date(start.getTime() + 120 * MS_PER_DAY));
    const after = await service.isPivotReached("user-1");

    expect(before).toBe(false);
    expect(after).toBe(false);
  });

  it("readiness never changes pivoted, however many reveal taps there are", async () => {
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;
    const low = makePorts({ rows: masteredRows(threshold), revealTaps: 0 }).service;
    const high = makePorts({ rows: masteredRows(threshold), revealTaps: 10_000 }).service;

    expect((await low.getStatus("u")).pivoted).toBe(true);
    expect((await high.getStatus("u")).pivoted).toBe(true);
  });
});

describe("pivot status — readiness diagnostic (Epic 40 / Story 40-5)", () => {
  it("reads reveal taps over the trailing window measured from the injected clock", async () => {
    const now = new Date("2026-12-20T12:00:00Z");
    const { ports, service } = makePorts({ now, revealTaps: 3 });

    await service.getStatus("user-1");

    const expectedSince = new Date(now.getTime() - READINESS_WINDOW_DAYS * MS_PER_DAY);
    expect(ports.countRevealTapsSince).toHaveBeenCalledWith("user-1", expectedSince);
  });

  it("the dependency ratio is null while the reader-token denominator is not recorded", async () => {
    const { service } = makePorts({ revealTaps: 5 });

    const status = await service.getStatus("user-1");

    expect(status.readiness.dependencyRatio).toBeNull();
  });

  it("homophoneClusters is 0 while no wrong candidates are recorded", async () => {
    const { service } = makePorts({ revealTaps: 5 });

    expect((await service.getStatus("user-1")).readiness.homophoneClusters).toBe(0);
  });
});

describe("computeDependencyRatio", () => {
  it("is taps over tokens opened", () => {
    expect(computeDependencyRatio(3, 6)).toBe(0.5);
  });

  it("is null, not 0, when no reader tokens were opened", () => {
    expect(computeDependencyRatio(3, 0)).toBeNull();
  });

  it("is null when the denominator is unknown", () => {
    expect(computeDependencyRatio(3, null)).toBeNull();
  });
});

describe("countHomophoneClusters", () => {
  it("counts distinct Pinyin syllables among wrong candidates", () => {
    expect(
      countHomophoneClusters([{ syllable: "ma" }, { syllable: "ma" }, { syllable: "ni" }]),
    ).toBe(2);
  });

  it("is 0 for no wrong candidates", () => {
    expect(countHomophoneClusters([])).toBe(0);
  });
});

describe("toPivotTrack", () => {
  it("narrows only the two closed track values", () => {
    expect(toPivotTrack("fast_casual")).toBe("fast_casual");
    expect(toPivotTrack("standard_hsk")).toBe("standard_hsk");
    expect(toPivotTrack("bogus")).toBeNull();
    expect(toPivotTrack(null)).toBeNull();
    expect(toPivotTrack(undefined)).toBeNull();
  });
});

describe("pivot status — flag-gated status for a request (Epic 48 / Story 48-4)", () => {
  const PRE_PIVOT_EMPTY = {
    pivoted: false,
    eligible: false,
    acknowledged: false,
    track: null,
    masteredSpoken: 0,
    threshold: GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
    readiness: { dependencyRatio: null, homophoneClusters: 0 },
  };

  it("flag ON: a signed-in learner gets their own status, evaluated for that user", async () => {
    const { ports, releaseFlags, service } = makePorts({ rows: masteredRows(7), flagOn: true });

    const status = await service.getStatusForRequest("learner-1");

    expect(releaseFlags.isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", {
      userId: "learner-1",
    });
    expect(ports.findGate).toHaveBeenCalledWith("learner-1");
    expect(status).toMatchObject({
      track: "fast_casual",
      masteredSpoken: 7,
      threshold: GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
    });
  });

  it("flag OFF: a signed-in learner gets the empty pre-pivot body and no learner row is read", async () => {
    const { ports, releaseFlags, service } = makePorts({
      rows: masteredRows(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN),
      flagOn: false,
    });

    await expect(service.getStatusForRequest("learner-1")).resolves.toEqual(PRE_PIVOT_EMPTY);
    expect(releaseFlags.isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", {
      userId: "learner-1",
    });
    expect(ports.findGate).not.toHaveBeenCalled();
    expect(ports.findSpokenRows).not.toHaveBeenCalled();
    expect(ports.countRevealTapsSince).not.toHaveBeenCalled();
  });

  it("guest, flag ON: evaluated with a null userId and answered with the empty guest status", async () => {
    const { ports, releaseFlags, service } = makePorts({ flagOn: true });

    await expect(service.getStatusForRequest(undefined)).resolves.toEqual(PRE_PIVOT_EMPTY);
    expect(releaseFlags.isEnabled).toHaveBeenCalledWith("month4_pivot_enabled", { userId: null });
    expect(ports.findGate).not.toHaveBeenCalled();
  });

  it("guest, flag OFF: the same empty pre-pivot body a guest gets with the flag on", async () => {
    const { service } = makePorts({ flagOn: false });

    await expect(service.getStatusForRequest(undefined)).resolves.toEqual(PRE_PIVOT_EMPTY);
  });
});

describe("createPivotStatusService (repository wiring)", () => {
  it("maps the PhaseGate track and reads reveal events by the pinyin_reveal_logged type", async () => {
    const pivotRepository = {
      findPhaseGateByUser: vi.fn(async () => ({
        track: "fast_casual",
        pivotPreviewAcknowledgedAt: new Date("2026-12-19T09:00:00Z"),
      })),
      findAudioSpokenWordEvidence: vi.fn(async () =>
        masteredRows(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN),
      ),
    };
    const activityService = {
      countRevealTapsSince: vi.fn(async () => 2),
      listEventsSince: vi.fn(async (_userId: string, type: string) =>
        type === "reader_tokens_opened"
          ? [{ payload: { tokenCount: 30 } }, { payload: { tokenCount: 10 } }]
          : [{ payload: { syllable: "hao" } }],
      ),
    };
    const service = createPivotStatusService({
      pivotRepository: pivotRepository as never,
      activityService: activityService as never,
      releaseFlags: { isEnabled: async () => true },
      now: () => new Date("2026-12-20T00:00:00Z"),
    });

    const status = await service.getStatus("user-1");

    expect(pivotRepository.findPhaseGateByUser).toHaveBeenCalledWith("user-1");
    expect(pivotRepository.findAudioSpokenWordEvidence).toHaveBeenCalledWith("user-1");
    expect(activityService.countRevealTapsSince).toHaveBeenCalledWith("user-1", expect.any(Date));
    expect(status.track).toBe("fast_casual");
    expect(status.acknowledged).toBe(true);
    expect(status.pivoted).toBe(true);
    expect(status.readiness).toEqual({ dependencyRatio: 0.05, homophoneClusters: 1 });
  });

  it("a PhaseGate with a null acknowledgment timestamp is eligible but not pivoted", async () => {
    const service = createPivotStatusService({
      pivotRepository: {
        findPhaseGateByUser: vi.fn(async () => ({
          track: "fast_casual",
          pivotPreviewAcknowledgedAt: null,
        })),
        findAudioSpokenWordEvidence: vi.fn(async () =>
          masteredRows(GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN),
        ),
      } as never,
      activityService: {
        countRevealTapsSince: vi.fn(async () => 0),
        listEventsSince: vi.fn(async () => []),
      } as never,
      releaseFlags: { isEnabled: async () => true },
    });

    const status = await service.getStatus("user-1");

    expect(status).toMatchObject({ eligible: true, acknowledged: false, pivoted: false });
  });

  it("a learner with no PhaseGate has no track and is not pivoted", async () => {
    const service = createPivotStatusService({
      pivotRepository: {
        findPhaseGateByUser: vi.fn(async () => null),
        findAudioSpokenWordEvidence: vi.fn(async () => masteredRows(999)),
      } as never,
      activityService: {
        countRevealTapsSince: vi.fn(async () => 0),
        listEventsSince: vi.fn(async () => []),
      } as never,
      releaseFlags: { isEnabled: async () => true },
    });

    const status = await service.getStatus("user-1");

    expect(status.track).toBeNull();
    expect(status.pivoted).toBe(false);
  });
});
