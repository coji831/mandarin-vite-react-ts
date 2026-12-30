/**
 * @file features/session/components/__tests__/WordSheetCharacters.test.tsx
 * @description Tests for the character buttons of WordSheet (Epic 54 / Story 54-4): one
 * "Character X" button per Hanzi when the reader passes `onOpenCharacter`, which receives the
 * character and the source word; no buttons when the prop is absent (the session run's sheet).
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { WordSheet } from "../WordSheet";

const mocks = vi.hoisted(() => ({ sheet: {} as Record<string, unknown> }));

vi.mock("../../hooks/useWordSheet", () => ({
  useWordSheet: () => mocks.sheet,
}));

const XIHUAN = {
  glyph: "喜欢",
  wordId: "word-xihuan",
  pinyin: "xǐhuan",
  toneNumbers: [3, 1],
  gloss: "to like",
  saveDimension: "digital_recognition",
};

function setWord() {
  mocks.sheet = {
    lookup: { status: "ready", data: XIHUAN, retry: vi.fn() },
    word: XIHUAN,
    saveAllowed: true,
    save: { state: "idle", save: vi.fn() },
    isPlayLoading: false,
    playUnavailable: false,
    play: vi.fn(),
  };
}

describe("WordSheet character buttons", () => {
  it("renders one Character button per Hanzi and opens the tapped one with the source word", async () => {
    setWord();
    const onOpenCharacter = vi.fn();
    render(
      <MemoryRouter>
        <WordSheet isOpen glyph="喜欢" onClose={vi.fn()} onOpenCharacter={onOpenCharacter} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Character 喜" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Character 欢" }));

    expect(onOpenCharacter).toHaveBeenCalledWith("欢", {
      glyph: "喜欢",
      pinyin: "xǐhuan",
      gloss: "to like",
    });
  });

  it("renders no character buttons when onOpenCharacter is absent", () => {
    setWord();
    render(
      <MemoryRouter>
        <WordSheet isOpen glyph="喜欢" onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("button", { name: /^Character/ })).not.toBeInTheDocument();
  });
});
