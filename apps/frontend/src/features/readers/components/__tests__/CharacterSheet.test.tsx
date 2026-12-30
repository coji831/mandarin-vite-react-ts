/**
 * @file features/readers/components/__tests__/CharacterSheet.test.tsx
 * @description Tests for CharacterSheet (Epic 54 / Story 54-4): the "From" line, the parts with
 * a radical link, the no-parts and error states, and Save wiring (disabled with "No card" when the
 * dictionary has no row). The hooks are mocked so each state is set directly.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { CharacterSheet } from "../CharacterSheet";

const mocks = vi.hoisted(() => ({
  lookup: {} as Record<string, unknown>,
  save: {} as Record<string, unknown>,
  decomposition: {} as Record<string, unknown>,
  audio: {} as Record<string, unknown>,
}));

vi.mock("../../hooks/useWordLookup", () => ({ useWordLookup: () => mocks.lookup }));
vi.mock("../../hooks/useSaveWord", () => ({ useSaveWord: () => mocks.save }));
vi.mock("../../hooks/useCharacterDecomposition", () => ({
  useCharacterDecomposition: () => mocks.decomposition,
}));
vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useRunAudio: () => mocks.audio,
}));

const WORD_XIHUAN = {
  glyph: "喜",
  wordId: "word-xi",
  pinyin: "xǐ",
  toneNumbers: [3],
  gloss: "to like",
  saveDimension: "digital_recognition",
};

function setState(
  overrides: {
    lookup?: Record<string, unknown>;
    save?: Record<string, unknown>;
    decomposition?: Record<string, unknown>;
    audio?: Record<string, unknown>;
  } = {},
) {
  mocks.lookup = {
    status: "ready",
    data: WORD_XIHUAN,
    retry: vi.fn(),
    ...overrides.lookup,
  };
  mocks.save = { state: "idle", save: vi.fn(), ...overrides.save };
  mocks.decomposition = {
    status: "ready",
    parts: [
      { glyph: "口", type: "semantic", meaning: "mouth", isRadical: true },
      { glyph: "吉", type: "phonetic", meaning: null, isRadical: false },
    ],
    retry: vi.fn(),
    ...overrides.decomposition,
  };
  mocks.audio = { play: vi.fn(), isLoading: false, unavailable: false, ...overrides.audio };
}

const source = { glyph: "喜欢", pinyin: "xǐhuan", gloss: "to like" };

function renderSheet(glyph = "喜", onClose = vi.fn()) {
  render(
    <MemoryRouter>
      <CharacterSheet isOpen glyph={glyph} source={source} onClose={onClose} />
    </MemoryRouter>,
  );
  return onClose;
}

describe("CharacterSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setState();
  });

  it("titles the dialog with the character and shows the From line from the source word", () => {
    renderSheet();
    expect(screen.getByRole("dialog", { name: "喜 · character" })).toBeInTheDocument();
    expect(screen.getByText("From 喜欢 (xǐhuan, to like)")).toBeInTheDocument();
  });

  it("lists the parts with their meanings and links a radical part to the radical library", () => {
    renderSheet();
    const radical = screen.getByRole("link", { name: "口 mouth" });
    expect(radical).toHaveAttribute("href", "/library/radicals");
    expect(screen.getByText(/Parts:/)).toHaveTextContent("Parts: 口 mouth, 吉");
    expect(screen.queryByRole("link", { name: "吉" })).not.toBeInTheDocument();
  });

  it("hides the parts line when the character has no parts", () => {
    setState({ decomposition: { status: "ready", parts: [] } });
    renderSheet();
    expect(screen.queryByText(/Parts:/)).not.toBeInTheDocument();
  });

  it("offers a retry when the parts fail to load", async () => {
    const retry = vi.fn();
    setState({ decomposition: { status: "error", parts: [], retry } });
    renderSheet();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load this character.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("disables Save with 'No card for this character yet' when the dictionary has no row", () => {
    setState({ lookup: { status: "missing", data: null } });
    renderSheet("欢");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.getByText("No card for this character yet")).toBeInTheDocument();
  });

  it("saves the one-character word when the dictionary has it", async () => {
    const save = vi.fn();
    setState({ save: { state: "idle", save } });
    renderSheet();
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("shows Saved and the review-queue status once the save succeeds", () => {
    setState({ save: { state: "saved", save: vi.fn() } });
    renderSheet();
    expect(screen.getByRole("button", { name: "Saved" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Added to your review queue.");
  });

  it("plays the character when Play is pressed", async () => {
    const play = vi.fn();
    setState({ audio: { play, isLoading: false, unavailable: false } });
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(play).toHaveBeenCalledWith("喜");
  });

  it("says audio is unavailable in the status line when the audio failed", () => {
    setState({ audio: { play: vi.fn(), isLoading: false, unavailable: true } });
    renderSheet();
    expect(screen.getByRole("status")).toHaveTextContent("Audio is unavailable right now.");
  });

  it("calls onClose from the sheet's Close control", async () => {
    const onClose = renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
