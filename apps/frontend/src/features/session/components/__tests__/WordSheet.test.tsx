/**
 * @file features/session/components/__tests__/WordSheet.test.tsx
 * @description Tests for WordSheet: title with pinyin, the gloss line, Play and Save wiring, the
 * save states and Close. The hook is mocked so each state is set directly.
 * Epic 51 / Story 51-3.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { WordSheet } from "../WordSheet";
import type { UseWordSheetResult } from "../../hooks/useWordSheet";

const mocks = vi.hoisted(() => ({ sheet: {} as Record<string, unknown> }));

vi.mock("../../hooks/useWordSheet", () => ({
  useWordSheet: () => mocks.sheet,
}));

function setSheet(overrides: Partial<UseWordSheetResult> & Record<string, unknown> = {}) {
  const base = {
    lookup: { status: "ready", data: null, retry: vi.fn() },
    word: {
      glyph: "你",
      wordId: "word-ni",
      pinyin: "nǐ",
      toneNumbers: [3],
      gloss: "you",
      saveDimension: "digital_recognition",
    },
    saveAllowed: true,
    save: { state: "idle", save: vi.fn() },
    isPlayLoading: false,
    playUnavailable: false,
    play: vi.fn(),
  };
  mocks.sheet = { ...base, ...overrides };
  return mocks.sheet as typeof base;
}

function renderSheet(onClose = vi.fn()) {
  return render(
    <MemoryRouter>
      <WordSheet isOpen glyph="你" onClose={onClose} />
    </MemoryRouter>,
  );
}

describe("WordSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the word and pinyin in the title and the gloss with (in this sentence)", () => {
    setSheet();
    renderSheet();
    expect(screen.getByRole("dialog", { name: "你 nǐ" })).toBeInTheDocument();
    expect(screen.getByText("you (in this sentence)")).toBeInTheDocument();
  });

  it("plays the glyph from the Play button", async () => {
    const sheet = setSheet();
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(sheet.play).toHaveBeenCalledTimes(1);
  });

  it("saves from the Save button when save is allowed", async () => {
    const sheet = setSheet();
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(sheet.save.save).toHaveBeenCalledTimes(1);
  });

  it("disables Save when the learner has no track and links to choose a goal", () => {
    setSheet({ saveAllowed: false, word: { ...mocksWord(), saveDimension: null } });
    renderSheet();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "Choose your learning goal to save words" }),
    ).toBeInTheDocument();
  });

  it("asks a guest to sign in, not to choose a goal", () => {
    setSheet({ saveAllowed: false, word: { ...mocksWord(), saveDimension: null } });
    render(
      <MemoryRouter>
        <WordSheet isOpen isGuest glyph="你" onClose={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Sign in to save this word" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Choose your learning goal to save words" }),
    ).not.toBeInTheDocument();
  });

  it("shows Saved, disabled, and the review-queue status after a save", () => {
    setSheet({ save: { state: "saved", save: vi.fn() } });
    renderSheet();
    expect(screen.getByRole("button", { name: "Saved" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Added to your review queue.");
  });

  it("says so when Play could make no sound", () => {
    setSheet({ playUnavailable: true });
    renderSheet();
    expect(screen.getByText("Audio is unavailable right now.")).toBeTruthy();
  });

  it("shows the save error as an alert", () => {
    setSheet({ save: { state: "error", save: vi.fn() } });
    renderSheet();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save this word. Try again.");
  });

  it("shows the offline save message", () => {
    setSheet({ save: { state: "offline", save: vi.fn() } });
    renderSheet();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You are offline. Save when you reconnect.",
    );
  });

  it("links to sign in when the save is unauthorized", () => {
    setSheet({ save: { state: "unauthorized", save: vi.fn() } });
    renderSheet();
    expect(screen.getByRole("link", { name: "Sign in to save this word" })).toBeInTheDocument();
  });

  it("shows No definition yet when the word has no row", () => {
    setSheet({
      lookup: { status: "missing", data: null, retry: vi.fn() },
      word: null,
      saveAllowed: false,
    });
    renderSheet();
    expect(screen.getByText("No definition yet")).toBeInTheDocument();
  });

  it("shows a lookup error with a retry", async () => {
    const sheet = setSheet({
      lookup: { status: "error", data: null, retry: vi.fn() },
      word: null,
      saveAllowed: false,
    });
    renderSheet();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load this word.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(sheet.lookup.retry).toHaveBeenCalledTimes(1);
  });

  it("closes through the sheet Close", async () => {
    setSheet();
    const onClose = vi.fn();
    renderSheet(onClose);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
});

function mocksWord() {
  return {
    glyph: "你",
    wordId: "word-ni",
    pinyin: "nǐ",
    toneNumbers: [3],
    gloss: "you",
    saveDimension: "digital_recognition",
  };
}
