/**
 * @file WritingPractice.test.tsx
 * @description Epic 36 / 36-5 and Epic 55 / 55-11: the writing list equals the seed's 102 `isHskHandwritingSubset`
 * characters (74 at level 1, 28 at level 2), the write frame checks each stroke and saves the result, and falls back to
 * self-grade through the rating service when it does not.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "shared/api";
import { WritingPracticePage } from "../../../../pages/learn/writing-practice/WritingPracticePage";
import {
  SUBSET_CHARACTERS,
  SUBSET_LEVEL_ONE,
  SUBSET_LEVEL_TWO,
  resolveSubsetCharacter,
} from "../../constants/subset";

let strokeData: "ready" | "missing" = "ready";
let signedIn = true;
let goal: 1 | 2 = 1;
/** The options of the quiz that is running, so a test can draw a right or a wrong stroke. */
let quiz: { onCorrectStroke: (s: { strokeNum: number }) => void; onMistake: () => void } | null;

vi.mock("shared/api", () => ({
  apiClient: {
    post: vi.fn().mockResolvedValue({}),
    get: vi.fn(async (url: string) => {
      if (url.includes("hsk/goal")) return { data: { success: true, data: { level: goal } } };
      return { data: { readings: [{ pinyin: "chá" }], definition: "tea; tea plant" } };
    }),
  },
}));

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: signedIn, isLoading: false }),
}));

vi.mock("hanzi-writer", () => ({
  default: {
    create: (
      _node: HTMLElement,
      _character: string,
      options: {
        onLoadCharDataSuccess: (data: { strokes: string[] }) => void;
        onLoadCharDataError: () => void;
      },
    ) => {
      void Promise.resolve().then(() => {
        if (strokeData === "ready") options.onLoadCharDataSuccess({ strokes: ["a", "b"] });
        else options.onLoadCharDataError();
      });
      return {
        quiz: (given: typeof quiz) => {
          quiz = given;
        },
        cancelQuiz: () => {},
        hideCharacter: () => {},
        animateCharacter: (given?: { onComplete?: () => void }) => given?.onComplete?.(),
      };
    },
  },
}));

const SEED = join(__dirname, "..", "..", "..", "..", "..", "..", "..", "content", "seed", "phase2");
const readSeed = <T,>(name: string): T => JSON.parse(readFileSync(join(SEED, name), "utf8")) as T;

function seedSubsetByLevel(): { level1: string[]; level2: string[] } {
  const ids = readSeed<{ isHskHandwritingSubset: string[] }>(
    "character-tags.json",
  ).isHskHandwritingSubset;
  const byId = new Map(
    readSeed<{ id: string; glyph: string; hskLevel: number }[]>("characters.json").map((c) => [
      c.id,
      c,
    ]),
  );
  const rows = ids.map((id) => byId.get(id) as { glyph: string; hskLevel: number });
  return {
    level1: rows.filter((r) => r.hskLevel === 1).map((r) => r.glyph),
    level2: rows.filter((r) => r.hskLevel === 2).map((r) => r.glyph),
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/write"]}>
      <WritingPracticePage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  strokeData = "ready";
  signedIn = true;
  goal = 1;
  quiz = null;
  vi.mocked(apiClient.post).mockClear();
});

describe("writing list (36-5, 55-1)", () => {
  it("the list equals the seed's 102 isHskHandwritingSubset characters, split 74 and 28 by level", () => {
    const seed = seedSubsetByLevel();
    expect(SUBSET_CHARACTERS).toHaveLength(102);
    expect(SUBSET_LEVEL_ONE).toHaveLength(74);
    expect(SUBSET_LEVEL_TWO).toHaveLength(28);
    expect([...SUBSET_LEVEL_ONE]).toEqual(seed.level1);
    expect([...SUBSET_LEVEL_TWO]).toEqual(seed.level2);
  });

  it("reaches only subset characters", () => {
    expect(resolveSubsetCharacter("我")).toBe("");
    expect(resolveSubsetCharacter("茶")).toBe("茶");
    expect(resolveSubsetCharacter("喝")).toBe("喝");
  });
});

/** Waits for the quiz to start, then draws `count` accepted strokes. */
async function draw(count: number) {
  await waitFor(() => expect(quiz).not.toBeNull());
  for (let strokeNum = 0; strokeNum < count; strokeNum += 1) {
    act(() => quiz!.onCorrectStroke({ strokeNum }));
  }
}

describe("write frame (55-11)", () => {
  it("names the picks by pinyin and never shows the character to be written", async () => {
    renderPage();
    expect(await screen.findByText("Write the character for chá · tea")).toBeInTheDocument();
    expect(screen.getByText("Official list, level 1. Pick one:")).toBeInTheDocument();
    for (const character of SUBSET_LEVEL_ONE.slice(0, 4)) {
      expect(screen.queryByText(character)).toBeNull();
    }
  });

  it("saves a character written in order without a miss as got", async () => {
    renderPage();
    await draw(2);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Correct: 2 of 2 strokes, in order.")).toBeInTheDocument();
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining("handwriting/rate"),
      expect.objectContaining({ mode: "clean_recall", self_grade: "got_it" }),
    );
  });

  it("does not count a wrong stroke, and saves a missed attempt as needing practice", async () => {
    renderPage();
    await draw(1);
    act(() => quiz!.onMistake());
    expect(screen.getByText("1 of 2 strokes. 1 missed.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Correct: 1 of 2 strokes, in order.")).toBeInTheDocument();
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ self_grade: "needs_practice" }),
      ),
    );
  });

  it("saves nothing for a guest", async () => {
    signedIn = false;
    renderPage();
    await draw(2);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Sign in to save your progress.")).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("offers the self-grade fallback when stroke data is missing and records it", async () => {
    strokeData = "missing";
    renderPage();
    expect(await screen.findByText("No stroke data for this character")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.getByText("Marked as got it.")).toBeInTheDocument());
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining("handwriting/rate"),
      expect.objectContaining({ itemType: "character", self_grade: "got_it" }),
    );
  });

  it("offers the level of the HSK goal", async () => {
    goal = 2;
    renderPage();
    expect(await screen.findByText("Official list, level 2. Pick one:")).toBeInTheDocument();
  });
});
