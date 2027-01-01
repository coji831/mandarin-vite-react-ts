/**
 * @file apps/backend/src/modules/progress/services/__tests__/ProgressSummaryService.test.ts
 * @description Epic 53 / Story 53-2: the week boundary on both sides of UTC, what "reviews" counts, the day count in
 *   local time, `hasActivity`, and the offset range. The repository and the readers are fakes.
 */
import { describe, it, expect, vi } from "vitest";
import {
  InvalidTzOffsetError,
  ProgressSummaryService,
  isValidTzOffset,
  localDayNumber,
  mondayStartUtc,
} from "../ProgressSummaryService.js";

const iso = (value: string) => new Date(value);

function service(options: {
  wordIds?: string[];
  writingIds?: string[];
  read?: number;
  written?: number;
  hear?: number;
  say?: number;
  latest?: Date | null;
  weekStudy?: Date[];
  weekRatings?: Date[];
}) {
  const repository = {
    wordIds: vi.fn(async () => options.wordIds ?? []),
    writingListCharacterIds: vi.fn(async () => options.writingIds ?? []),
    countReadWords: vi.fn(async () => options.read ?? 0),
    countSpokenWords: vi.fn(async () => ({ hear: options.hear ?? 0, say: options.say ?? 0 })),
    countWrittenCharacters: vi.fn(async () => options.written ?? 0),
  };
  const study = {
    latest: vi.fn(async () => options.latest ?? null),
    between: vi.fn(async () => options.weekStudy ?? []),
  };
  const events = { studyTimesBetween: vi.fn(async () => options.weekRatings ?? []) };
  return {
    summary: new ProgressSummaryService({ repository, study, events } as never),
    events,
    repository,
    study,
  };
}

describe("mondayStartUtc (Epic 53 / Story 53-2)", () => {
  it("finds Monday 00:00 local for an offset east of UTC", () => {
    // Wed 2026-12-30 10:00 UTC+7 is Wed 17:00 local; the week starts Mon 2026-12-28 00:00 local = Sun 17:00 UTC.
    expect(mondayStartUtc(iso("2026-12-30T10:00:00.000Z"), 420).toISOString()).toBe(
      "2026-12-27T17:00:00.000Z",
    );
  });

  it("finds Monday 00:00 local for an offset west of UTC", () => {
    // Wed 2026-12-30 03:00 UTC is Tue 2026-12-29 20:00 at UTC-7, still that week: Monday 2026-12-28 00:00 local = 07:00 UTC.
    expect(mondayStartUtc(iso("2026-12-30T03:00:00.000Z"), -420).toISOString()).toBe(
      "2026-12-28T07:00:00.000Z",
    );
  });

  it("starts the week on Monday itself at 00:00 local", () => {
    // Mon 2026-12-28 00:00 at UTC+7 is Sun 2026-12-27 17:00 UTC: the week starts at that instant.
    expect(mondayStartUtc(iso("2026-12-27T17:00:00.000Z"), 420).toISOString()).toBe(
      "2026-12-27T17:00:00.000Z",
    );
  });

  it("puts a Sunday late at night in the previous week", () => {
    // Sun 2026-12-27 23:59 local (UTC+7) is still the week that began Mon 2026-12-21 00:00 local.
    expect(mondayStartUtc(iso("2026-12-27T16:59:00.000Z"), 420).toISOString()).toBe(
      "2026-12-20T17:00:00.000Z",
    );
  });
});

describe("the week boundary (Epic 53 / Story 53-2 AC: just before and just after Monday 00:00 local)", () => {
  // Now is Wed 2026-12-30 12:00 UTC+7. This week starts Mon 2026-12-28 00:00 local = 2026-12-27T17:00Z.
  const now = iso("2026-12-30T05:00:00.000Z");

  it("a study action at Monday 00:00 local is in this week, and the window starts there", async () => {
    const after = iso("2026-12-27T17:00:00.000Z"); // Mon 00:00:00 local
    const { summary, events, study } = service({ weekStudy: [after], weekRatings: [after] });

    const result = await summary.summary("user-1", 420, now);

    expect(study.between).toHaveBeenCalledWith(
      "user-1",
      iso("2026-12-27T17:00:00.000Z"),
      expect.any(Date),
    );
    expect(events.studyTimesBetween).toHaveBeenCalledWith(
      "user-1",
      ["review_rating"],
      iso("2026-12-27T17:00:00.000Z"),
      expect.any(Date),
    );
    expect(result.week).toEqual({ days: 1, reviews: 1 });
  });

  it("a read with no study in the window reports zero days and zero reviews", async () => {
    const { summary, study } = service({ weekStudy: [] });
    const result = await summary.summary("user-1", 420, now);
    expect(result.week).toEqual({ days: 0, reviews: 0 });
    expect(study.between).toHaveBeenCalledTimes(1);
  });
});

describe("week counts (Epic 53 / Story 53-2)", () => {
  const now = iso("2026-12-30T05:00:00.000Z");

  it("counts distinct local dates for days", async () => {
    const weekStudy = [
      iso("2026-12-28T02:00:00.000Z"), // Mon local
      iso("2026-12-28T09:00:00.000Z"), // Mon local, same day
      iso("2026-12-29T10:00:00.000Z"), // Tue local
    ];
    const { summary } = service({ weekStudy });
    expect((await summary.summary("user-1", 420, now)).week.days).toBe(2);
  });

  it("counts reviews as card ratings only, not every study action", async () => {
    // The fake reads review_rating events only; the summary reports their count, not the wider study list.
    const { summary } = service({
      weekStudy: [iso("2026-12-28T02:00:00.000Z"), iso("2026-12-28T03:00:00.000Z")],
      weekRatings: [iso("2026-12-28T02:00:00.000Z")],
    });
    expect((await summary.summary("user-1", 420, now)).week).toEqual({ days: 1, reviews: 1 });
  });

  it("uses the learner's local day, so one late-night UTC instant can fall on two local days", () => {
    const at = iso("2026-12-28T17:30:00.000Z"); // Mon 00:30 at UTC+7 and Mon 17:30 at UTC
    expect(localDayNumber(at, 420)).toBe(localDayNumber(iso("2026-12-29T00:00:00.000Z"), 420));
    expect(localDayNumber(at, 0)).not.toBe(localDayNumber(iso("2026-12-29T00:00:00.000Z"), 0));
  });
});

describe("summary shape (Epic 53 / Story 53-2)", () => {
  const now = iso("2026-12-30T05:00:00.000Z");

  it("reports level 1 and the counts it read", async () => {
    const { summary } = service({
      wordIds: ["w1", "w2", "w3"],
      writingIds: ["c1", "c2"],
      read: 2,
      hear: 3,
      say: 1,
      written: 1,
      latest: iso("2026-12-20T00:00:00.000Z"),
    });
    expect(await summary.summary("user-1", 420, now)).toEqual({
      level: 1,
      words: { total: 3, read: 2, hear: 3, say: 1 },
      characters: { total: 2, write: 1 },
      week: { days: 0, reviews: 0 },
      hasActivity: true,
    });
  });

  it("hasActivity is false only with no study activity and every count zero", async () => {
    const empty = await service({ wordIds: ["w1"], writingIds: ["c1"] }).summary.summary(
      "u",
      420,
      now,
    );
    expect(empty.hasActivity).toBe(false);
    expect(empty.words.total).toBe(1);
  });

  it("counts heard and said over the asked level's word set (Story 56-3)", async () => {
    const { summary, repository } = service({ wordIds: ["w1", "w2"], hear: 2, say: 1 });
    const result = await summary.summary("user-1", 420, now, 2);
    expect(repository.wordIds).toHaveBeenCalledWith(2);
    expect(repository.countSpokenWords).toHaveBeenCalledWith("user-1", ["w1", "w2"]);
    expect(result.words).toEqual({ total: 2, read: 0, hear: 2, say: 1 });
  });

  it.each([{ hear: 1 }, { say: 1 }])(
    "hasActivity is true with only speaking records %o (Story 56-3)",
    async (counts) => {
      const { summary } = service({ wordIds: ["w1"], ...counts });
      expect((await summary.summary("u", 420, now)).hasActivity).toBe(true);
    },
  );

  it("hasActivity is true when the learner studied before this week", async () => {
    const { summary } = service({ latest: iso("2026-11-01T00:00:00.000Z") });
    expect((await summary.summary("u", 420, now)).hasActivity).toBe(true);
  });

  it("refuses an offset outside -840..840 or not a whole number", async () => {
    const { summary } = service({});
    await expect(summary.summary("u", 841, now)).rejects.toBeInstanceOf(InvalidTzOffsetError);
    await expect(summary.summary("u", -841, now)).rejects.toBeInstanceOf(InvalidTzOffsetError);
    await expect(summary.summary("u", 7.5, now)).rejects.toBeInstanceOf(InvalidTzOffsetError);
  });

  it("accepts exactly the range edges", () => {
    expect(isValidTzOffset(840)).toBe(true);
    expect(isValidTzOffset(-840)).toBe(true);
    expect(isValidTzOffset(841)).toBe(false);
  });
});

describe("ProgressSummaryService.levelTotals (Story 55-8)", () => {
  it("counts the words and writing-list characters of the level asked for", async () => {
    const { summary } = service({ wordIds: ["w-1", "w-2"], writingIds: ["c-1"] });
    await expect(summary.levelTotals(2)).resolves.toEqual({ level: 2, words: 2, characters: 1 });
  });
});
