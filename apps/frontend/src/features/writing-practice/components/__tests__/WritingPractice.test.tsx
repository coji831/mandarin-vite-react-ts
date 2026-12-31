/**
 * @file WritingPractice.test.tsx
 * @description Epic 36 / 36-5 and Epic 55 / 55-11: the writing list equals the seed's 102 `isHskHandwritingSubset`
 * characters (74 at level 1, 28 at level 2), the write frame checks strokes when stroke data exists, and falls back to
 * self-grade through the rating service when it does not.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { useEffect } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
import { SUBSET_COPY } from "../../constants/copy";

let strokeData: "ready" | "missing" = "ready";

vi.mock("shared/api", () => ({ apiClient: { post: vi.fn().mockResolvedValue({}) } }));

vi.mock("shared/components", async (orig) => ({
  ...(await orig<object>()),
  CharacterStrokePlayer: ({
    character,
    onStrokeCount,
    onLoadError,
  }: {
    character: string;
    onStrokeCount?: (total: number) => void;
    onLoadError?: () => void;
  }) => {
    useEffect(() => {
      if (strokeData === "ready") onStrokeCount?.(9);
      else onLoadError?.();
    }, [character, onStrokeCount, onLoadError]);
    return <div data-testid="player">{character}</div>;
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
  vi.mocked(apiClient.post).mockClear();
});

describe("writing list (36-5, 55-1)", () => {
  it("renders the 102-character copy verbatim", () => {
    renderPage();
    expect(
      screen.getByText(
        "Official HSK 1\u20132 Writing Subset: 102 chars (80% of study focuses on recognition)",
      ),
    ).toBeInTheDocument();
    expect(SUBSET_COPY).toBe(
      "Official HSK 1\u20132 Writing Subset: 102 chars (80% of study focuses on recognition)",
    );
  });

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

describe("write frame (55-11)", () => {
  it("checks strokes when stroke data exists and derives the count from the check", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText("Correct: 0 of 9 strokes.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next character" })).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it("offers the self-grade fallback when stroke data is missing and records it", async () => {
    strokeData = "missing";
    renderPage();
    expect(screen.getByText("No stroke data for this character")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.getByText("Marked as got it.")).toBeInTheDocument());
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining("handwriting/rate"),
      expect.objectContaining({
        itemType: "character",
        mode: "clean_recall",
        self_grade: "got_it",
      }),
    );
  });

  it("records a missed self-grade as needs_practice", async () => {
    strokeData = "missing";
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Missed it" }));
    await waitFor(() =>
      expect(screen.getByText("Marked as missed. Practise it again.")).toBeInTheDocument(),
    );
    expect(apiClient.post).toHaveBeenCalledWith(
      expect.stringContaining("handwriting/rate"),
      expect.objectContaining({ self_grade: "needs_practice" }),
    );
  });

  it("switches to the level-2 picks and moves to the next four characters", () => {
    renderPage();
    fireEvent.click(screen.getByRole("radio", { name: "HSK 2" }));
    expect(screen.getByRole("radio", { name: "心" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "发" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    fireEvent.click(screen.getByRole("button", { name: "Next character" }));
    expect(screen.getByRole("radio", { name: "意" })).toBeInTheDocument();
  });
});
