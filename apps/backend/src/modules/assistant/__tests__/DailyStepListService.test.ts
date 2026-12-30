/**
 * @file apps/backend/src/modules/assistant/__tests__/DailyStepListService.test.ts
 * @description Daily step list tests (Epic 51 / Story 51-2). The pure rule (`buildDailyStepList`): the fixed per-step
 *   estimates, the plain sum, the skipped zero-count steps and `made_for_you` never listed. The service with fakes: the
 *   guest path makes no read, a new account is offered new words, and a learner's counts run through the shared scheduler.
 */
import { describe, it, expect, vi } from "vitest";
import type { ContentDailyPlanTask } from "@mandarin/shared-types";
import {
  DAILY_STEP_ESTIMATE_MINUTES,
  EMPTY_DAILY_STEP_LIST,
  RUN_REVIEW_CAP,
  buildDailyStepList,
  localDayStartMs,
  parseDailyStepTzOffset,
  readStepAvailable,
} from "../types/daily-step-list.js";
import { DailyStepListService } from "../services/DailyStepListService.js";
import type { AIUsageContext } from "../../ai/types/ai-usage.js";

const USER_ACTOR: AIUsageContext = { userId: "user-1", guestKey: null, idempotencyKey: "req-1" };
const GUEST_ACTOR: AIUsageContext = {
  userId: null,
  guestKey: "guest-hash",
  idempotencyKey: "req-2",
};

describe("buildDailyStepList (Story 51-2 rule)", () => {
  it("uses one fixed estimate per step kind", () => {
    expect(DAILY_STEP_ESTIMATE_MINUTES).toEqual({ review_due: 8, new_words: 4, read: 3 });
  });

  it("lists both steps with their fixed estimates and sums them without rounding", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 14, available: true },
      { kind: "new_words", count: 5, available: true },
      { kind: "made_for_you", count: null, available: true },
    ];

    expect(buildDailyStepList(tasks)).toEqual({
      steps: [
        { kind: "review_due", count: 14, estimateMinutes: 8 },
        { kind: "new_words", count: 5, estimateMinutes: 4 },
      ],
      totalEstimateMinutes: 12,
    });
  });

  it("omits a step whose count is zero or whose task is unavailable", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 0, available: false },
      { kind: "new_words", count: 3, available: true },
      { kind: "made_for_you", count: null, available: true },
    ];

    expect(buildDailyStepList(tasks)).toEqual({
      steps: [{ kind: "new_words", count: 3, estimateMinutes: 4 }],
      totalEstimateMinutes: 4,
    });
  });

  it("returns the empty list when no step is due", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 0, available: false },
      { kind: "new_words", count: 0, available: false },
      { kind: "made_for_you", count: null, available: false },
    ];

    expect(buildDailyStepList(tasks)).toEqual({ steps: [], totalEstimateMinutes: 0 });
  });
});

describe("DailyStepListService (Story 51-2)", () => {
  const DAY = 86_400_000;
  const row = (itemId: string, dueInDays: number, reviewedDaysAgo = 4) => ({
    id: itemId,
    itemType: "word",
    itemId,
    skillDimension: "digital_recognition",
    studyCount: 1,
    correctCount: 1,
    intervalDays: 1,
    nextReview: new Date(Date.now() + dueInDays * DAY - 60_000),
    lastReviewed: new Date(Date.now() - reviewedDaysAgo * DAY - 60_000),
  });

  function makeService(options: {
    rows?: ReturnType<typeof row>[];
    hsk12Ids?: string[];
    hsk1Ids?: string[];
    studiedKeys?: string[];
    /** Days since the learner last studied; null = never (Epic 53 / Story 53-1). */
    lastStudyDaysAgo?: number | null;
    /** The curated HSK 1 texts, and the finished rows (Epic 54 / Story 54-6). */
    passages?: Array<{ id: string; generatedById: string | null }>;
    finished?: Array<{ passageId: string; completedAt: Date | null }>;
  }) {
    const findByUserAndTypes = vi.fn(async () => options.rows ?? []);
    const findHsk12WordIds = vi.fn(async () => options.hsk12Ids ?? []);
    const findHsk1WordIds = vi.fn(async () => options.hsk1Ids ?? []);
    const load = vi.fn(async () => new Set(options.studiedKeys ?? []));
    const latest = vi.fn(async () =>
      options.lastStudyDaysAgo == null
        ? null
        : new Date(Date.now() - options.lastStudyDaysAgo * DAY - 60_000),
    );
    const findPassages = vi.fn(async () => options.passages ?? []);
    const findCompletedPassageRows = vi.fn(async () => options.finished ?? []);
    const service = new DailyStepListService({
      // The service reads only the schedule fields of a row.
      reviews: { findByUserAndTypes: findByUserAndTypes as never },
      wordPool: { findHsk12WordIds, findHsk1WordIds },
      studiedSet: { load },
      studyActivity: { latest },
      readers: {
        findPassages: findPassages as never,
        findCompletedPassageRows: findCompletedPassageRows as never,
      },
    });
    return { service, findByUserAndTypes, findHsk12WordIds, load, latest, findPassages };
  }

  it("returns the empty list to a guest with no read", async () => {
    const { service, findByUserAndTypes, findHsk12WordIds, load } = makeService({});

    await expect(service.getStepList(GUEST_ACTOR)).resolves.toEqual(EMPTY_DAILY_STEP_LIST);

    expect(load).not.toHaveBeenCalled();
    expect(findByUserAndTypes).not.toHaveBeenCalled();
    expect(findHsk12WordIds).not.toHaveBeenCalled();
  });

  it("offers a new account its first new words", async () => {
    const { service } = makeService({ hsk12Ids: ["w-a", "w-b"], hsk1Ids: ["w-a"] });

    await expect(service.getStepList(USER_ACTOR)).resolves.toEqual({
      ...EMPTY_DAILY_STEP_LIST,
      steps: [{ kind: "new_words", count: 2, estimateMinutes: 4 }],
      totalEstimateMinutes: 4,
      newWordsLeft: 1,
    });
  });

  it("counts the due words on their schedule, the new words and tomorrow's", async () => {
    const ids = ["w-a", "w-b", "w-c", "w-d", "w-e", "w-f", "w-g", "w-h", "w-i"];
    const { service, findByUserAndTypes } = makeService({
      rows: [row("w-a", 0), row("w-b", -2), row("w-c", 1, 3), row("w-other", 0)],
      hsk12Ids: ids,
      hsk1Ids: ids,
      lastStudyDaysAgo: 3,
    });

    await expect(service.getStepList(USER_ACTOR)).resolves.toEqual({
      steps: [
        { kind: "review_due", count: 2, estimateMinutes: 8 },
        { kind: "new_words", count: 5, estimateMinutes: 4 },
      ],
      totalEstimateMinutes: 12,
      newWordsLeft: 6,
      dueTomorrow: 1,
      daysSinceLastActivity: 3,
    });
    expect(findByUserAndTypes).toHaveBeenCalledWith("user-1", ["word"]);
  });

  it("caps the due words one run takes", async () => {
    const ids = Array.from({ length: RUN_REVIEW_CAP + 5 }, (_, i) => `w-${i}`);
    const { service } = makeService({ rows: ids.map((id) => row(id, 0)), hsk12Ids: ids });

    const list = await service.getStepList(USER_ACTOR);

    expect(list.steps[0]).toMatchObject({ kind: "review_due", count: RUN_REVIEW_CAP });
  });

  it("lists one read step when a curated HSK 1 text is unfinished (Story 54-6)", async () => {
    const { service, findPassages } = makeService({
      passages: [
        { id: "p-1", generatedById: null },
        { id: "p-2", generatedById: null },
      ],
    });

    const list = await service.getStepList(USER_ACTOR);

    expect(list.steps).toEqual([{ kind: "read", count: 1, estimateMinutes: 3 }]);
    expect(list.totalEstimateMinutes).toBe(3);
    expect(findPassages).toHaveBeenCalledWith(1, "user-1");
  });

  it("drops the read step once every curated HSK 1 text is finished", async () => {
    const { service } = makeService({
      passages: [{ id: "p-1", generatedById: null }],
      finished: [{ passageId: "p-1", completedAt: new Date(Date.now() - 3 * DAY) }],
    });

    expect((await service.getStepList(USER_ACTOR)).steps).toEqual([]);
  });

  it("drops the read step when a text was finished today in the caller's local day", async () => {
    // 00:30 on the caller's day at UTC+9 is 15:30 UTC the day before; finished 20 minutes ago is inside that day.
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-30T00:30:00+09:00"));
      const finishedAt = new Date("2026-12-30T00:10:00+09:00");
      const { service } = makeService({
        passages: [
          { id: "p-1", generatedById: null },
          { id: "p-2", generatedById: null },
        ],
        finished: [{ passageId: "p-1", completedAt: finishedAt }],
      });

      expect((await service.getStepList(USER_ACTOR, 540)).steps).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("offers the read step again when the only finish was on an earlier local day", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-30T12:00:00Z"));
      const { service } = makeService({
        passages: [
          { id: "p-1", generatedById: null },
          { id: "p-2", generatedById: null },
        ],
        // The caller's day starts at 15:00 UTC on 29 Dec (UTC+9). 14:50 UTC is 23:50 local on 29 Dec, the day before.
        finished: [{ passageId: "p-1", completedAt: new Date("2026-12-29T14:50:00Z") }],
      });

      expect((await service.getStepList(USER_ACTOR, 540)).steps).toEqual([
        { kind: "read", count: 1, estimateMinutes: 3 },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not offer a read step from a generated text", async () => {
    const { service } = makeService({ passages: [{ id: "gen-1", generatedById: "user-1" }] });

    expect((await service.getStepList(USER_ACTOR)).steps).toEqual([]);
  });

  it("does not read passages for a guest", async () => {
    const { service, findPassages } = makeService({
      passages: [{ id: "p-1", generatedById: null }],
    });

    await service.getStepList(GUEST_ACTOR);

    expect(findPassages).not.toHaveBeenCalled();
  });
});

describe("read step rule (Story 54-6)", () => {
  it("localDayStartMs gives the caller's local midnight in UTC", () => {
    // 2026-12-30T00:30 at UTC+9 is 2026-12-29T15:30Z; the local day starts 2026-12-29T15:00Z.
    const now = Date.parse("2026-12-29T15:30:00Z");
    expect(localDayStartMs(now, 540)).toBe(Date.parse("2026-12-29T15:00:00Z"));
    expect(localDayStartMs(now, 0)).toBe(Date.parse("2026-12-29T00:00:00Z"));
  });

  it("parseDailyStepTzOffset defaults to 0 and rejects what is not a whole number from -840 to 840", () => {
    expect(parseDailyStepTzOffset(undefined)).toBe(0);
    expect(parseDailyStepTzOffset("540")).toBe(540);
    expect(parseDailyStepTzOffset("-840")).toBe(-840);
    expect(parseDailyStepTzOffset("841")).toBeNull();
    expect(parseDailyStepTzOffset("9.5")).toBeNull();
    expect(parseDailyStepTzOffset(["540"])).toBeNull();
  });

  it("readStepAvailable is false with no curated text and true for an unfinished one", () => {
    const nowMs = Date.parse("2026-12-30T12:00:00Z");
    expect(
      readStepAvailable({ curatedPassageIds: [], finished: [], nowMs, tzOffsetMinutes: 0 }),
    ).toBe(false);
    expect(
      readStepAvailable({ curatedPassageIds: ["p-1"], finished: [], nowMs, tzOffsetMinutes: 0 }),
    ).toBe(true);
  });

  it("buildDailyStepList lists the read step last, with 3 minutes, and only when offered", () => {
    const tasks: ContentDailyPlanTask[] = [
      { kind: "review_due", count: 2, available: true },
      { kind: "new_words", count: 1, available: true },
    ];
    expect(buildDailyStepList(tasks, { readAvailable: true })).toEqual({
      steps: [
        { kind: "review_due", count: 2, estimateMinutes: 8 },
        { kind: "new_words", count: 1, estimateMinutes: 4 },
        { kind: "read", count: 1, estimateMinutes: 3 },
      ],
      totalEstimateMinutes: 15,
    });
    expect(buildDailyStepList(tasks).steps.map((s) => s.kind)).toEqual(["review_due", "new_words"]);
  });
});
