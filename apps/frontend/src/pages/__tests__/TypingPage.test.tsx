/**
 * @file pages/__tests__/TypingPage.test.tsx
 * @description The Pinyin typing drill at `/read/typing` (Epic 54 / Story 54-5): the page renders
 * the drill with its first word, Show answer reveals the Pinyin and then the meaning, and Back
 * leaves for the read list. The readers services are mocked; no server is reached.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { renderWithProviders } from "src/test-utils";
import { TypingPage } from "../learn/readers/TypingPage";
import { fetchPassageDetail, fetchPassages } from "features/readers/services/passageService";
import { fetchWordLookup } from "features/readers/services/wordLookupService";
import { useReadLevelStore } from "features/readers/stores/readLevelStore";
import type { PassageDetailApiResponse, PassageSummary } from "features/readers/types/api";

vi.mock("features/readers/services/passageService", () => ({
  fetchPassages: vi.fn(),
  fetchPassageDetail: vi.fn(),
}));

vi.mock("features/readers/services/wordLookupService", () => ({
  fetchWordLookup: vi.fn(),
}));

const PASSAGE: PassageSummary = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  knownShare: null,
  completed: false,
};

const DETAIL: PassageDetailApiResponse = {
  id: "p_tea",
  title: "At the tea shop",
  hskLevel: 1,
  sentences: [
    {
      index: 0,
      text: "我喜欢喝茶。",
      words: [
        { glyph: "喜欢", wordId: "w1", hskLevel: 1, pinyin: "xǐhuan", isKnown: false },
        { glyph: "茶", wordId: "w2", hskLevel: 1, pinyin: "chá", isKnown: false },
      ],
    },
  ],
};

function renderTypingPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/read/typing" element={<TypingPage />} />
      <Route path="/read" element={<p>READ LIST</p>} />
    </Routes>,
    { route: "/read/typing" },
  );
}

describe("TypingPage (Epic 54 / Story 54-5)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useReadLevelStore.setState({ level: 1 });
    vi.mocked(fetchPassages).mockResolvedValue([PASSAGE]);
    vi.mocked(fetchPassageDetail).mockResolvedValue(DETAIL);
    vi.mocked(fetchWordLookup).mockResolvedValue({
      glyph: "喜欢",
      wordId: "w1",
      pinyin: "xǐhuan",
      toneNumbers: [3, 1],
      gloss: "to like",
      saveDimension: null,
    } as never);
  });

  it("renders the drill with its heading, the first word and the Pinyin field", async () => {
    renderTypingPage();

    expect(screen.getByRole("heading", { name: "Type the Pinyin" })).toBeInTheDocument();
    expect(await screen.findByText("喜欢")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Pinyin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("reveals the Pinyin and then the meaning when Show answer is pressed", async () => {
    renderTypingPage();
    await screen.findByText("喜欢");

    expect(screen.queryByText("xǐhuan")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show answer" }));

    expect(await screen.findByText("xǐhuan · to like")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show answer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("returns to the read list from Back", async () => {
    renderTypingPage();
    await screen.findByText("喜欢");

    await userEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(await screen.findByText("READ LIST")).toBeInTheDocument();
  });
});
