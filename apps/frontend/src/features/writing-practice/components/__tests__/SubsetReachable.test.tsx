/**
 * @file SubsetReachable.test.tsx
 * @description Story 36-5: the verbatim subset copy and the reachable set equal the seed's
 * 100 `isHskHandwritingSubset` characters.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { WritingPracticePage } from "../../../../pages/learn/writing-practice/WritingPracticePage";
import { SUBSET_CHARACTERS, resolveSubsetCharacter } from "../../constants/subset";

vi.mock("shared/components", async (orig) => ({
  ...(await orig<object>()),
  CharacterStrokePlayer: ({ character }: { character: string }) => (
    <div data-testid="player">{character}</div>
  ),
}));

const SEED = join(__dirname, "..", "..", "..", "..", "..", "..", "..", "content", "seed", "phase2");
const readSeed = <T,>(name: string): T => JSON.parse(readFileSync(join(SEED, name), "utf8")) as T;

const seedSubset = (): string[] => {
  const ids = readSeed<{ isHskHandwritingSubset: string[] }>(
    "character-tags.json",
  ).isHskHandwritingSubset;
  const glyphs = new Map(
    readSeed<{ id: string; glyph: string }[]>("characters.json").map((c) => [c.id, c.glyph]),
  );
  return ids.map((id) => glyphs.get(id) as string);
};

function renderPage(search: string) {
  return render(
    <MemoryRouter initialEntries={[`/learn/writing-practice${search}`]}>
      <WritingPracticePage />
    </MemoryRouter>,
  );
}

describe("writing subset (36-5)", () => {
  it("renders the subset copy verbatim", () => {
    renderPage("?char=%E4%B8%8D");
    expect(
      screen.getByText(
        "Official HSK 1\u20132 Writing Subset: 100 chars (80% of study focuses on recognition)",
      ),
    ).toBeInTheDocument();
  });

  it("the selectable list equals the seed's isHskHandwritingSubset set", () => {
    const expected = seedSubset();
    expect(expected).toHaveLength(100);
    expect(expected.every(Boolean)).toBe(true);
    expect([...SUBSET_CHARACTERS].sort()).toEqual([...expected].sort());

    renderPage("");
    const links = screen.getAllByRole("link").map((a) => a.textContent);
    expect(links.sort()).toEqual([...expected].sort());
  });

  it("reaches only subset characters through ?char", () => {
    renderPage("?char=%E6%88%91");
    expect(screen.queryByTestId("player")).toBeNull();
    expect(screen.getByText("Choose a character to practise.")).toBeInTheDocument();
    expect(resolveSubsetCharacter("我")).toBe("");
    expect(resolveSubsetCharacter("不")).toBe("不");
  });
});
