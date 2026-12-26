/**
 * @file components/__tests__/WordPopover.test.tsx
 * @description Tests for WordPopover: lookup reveal, focus management, one-tap save
 * (success, failure, offline, guest), TTS replay and the hub hand-off.
 * Story 21.4: Reading UI + LexicalHub Phase 1
 * Story 39-5: Lookup-driven reveal, save through the review write, focus contract.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { login_page } from "shared/constants";
import { useScriptStore } from "shared/store";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import { useReadingStore } from "../../stores";
import { WordPopover } from "../WordPopover";
import type { WordLookupResponse } from "../../types/api";

const mocks = vi.hoisted(() => ({
  openHub: vi.fn(),
  fetchWordLookup: vi.fn(),
  saveWord: vi.fn(),
  recordWordReveal: vi.fn(),
  play: vi.fn(),
  audio: { error: null as string | null, isLoading: false },
  auth: { isAuthenticated: true },
}));

vi.mock("../../services/wordLookupService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../services/wordLookupService")>();
  return {
    ...actual,
    fetchWordLookup: mocks.fetchWordLookup,
    saveWord: mocks.saveWord,
    recordWordReveal: mocks.recordWordReveal,
  };
});

vi.mock("../../../auth", () => ({
  useAuth: () => ({ isAuthenticated: mocks.auth.isAuthenticated }),
}));

vi.mock("shared/store", async () => {
  const actual = await vi.importActual("shared/store");
  return { ...actual, openHub: mocks.openHub };
});

vi.mock("shared/hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("shared/hooks")>();
  return {
    ...actual,
    useAudioItemPlayback: () => ({
      play: mocks.play,
      pause: vi.fn(),
      stop: vi.fn(),
      status: "idle",
      isPlaying: false,
      isLoading: mocks.audio.isLoading,
      error: mocks.audio.error,
    }),
  };
});

const HAO: WordLookupResponse = {
  glyph: "好",
  wordId: "w_hao",
  pinyin: "hǎo",
  toneNumbers: [3],
  gloss: "good; fine",
  saveDimension: "digital_recognition",
};

const DIALOG_NAME = /Word details: 好/;

function renderPopover() {
  return render(
    <MemoryRouter>
      <WordPopover />
    </MemoryRouter>,
  );
}

function openFor(glyph: string) {
  useReadingStore.getState().openPopover(glyph, { left: 100, bottom: 200 } as DOMRect);
}

describe("WordPopover", () => {
  beforeEach(() => {
    useReadingStore.setState(useReadingStore.getInitialState());
    vi.clearAllMocks();
    mocks.audio.error = null;
    mocks.audio.isLoading = false;
    mocks.fetchWordLookup.mockResolvedValue(HAO);
    mocks.saveWord.mockResolvedValue(undefined);
    mocks.recordWordReveal.mockResolvedValue(undefined);
    mocks.auth.isAuthenticated = true;
  });

  it("traditional script: paints the glyph converted and keeps lookup and TTS simplified", async () => {
    showTraditionalScript();
    openFor("学习");

    renderPopover();

    expect(screen.getByText("學習")).toHaveAttribute("lang", "zh-Hant");
    expect(screen.getByRole("dialog", { name: "Word details: 學習" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Replay pronunciation" }));
    expect(mocks.play).toHaveBeenCalledWith("学习");
    expect(mocks.fetchWordLookup.mock.calls[0][0]).toBe("学习");
    useScriptStore.getState().reset();
  });

  it("signed-in tap: sends one reveal request for the lookup's word id", async () => {
    openFor("好");

    renderPopover();
    await screen.findByText("hǎo");

    await waitFor(() => expect(mocks.recordWordReveal).toHaveBeenCalledTimes(1));
    expect(mocks.recordWordReveal).toHaveBeenCalledWith("w_hao");
  });

  it("guest tap: makes no reveal request and still shows the lookup", async () => {
    mocks.auth.isAuthenticated = false;
    openFor("好");

    renderPopover();

    expect(await screen.findByText("hǎo")).toBeInTheDocument();
    expect(mocks.recordWordReveal).not.toHaveBeenCalled();
  });

  it("renders explainSlot after the Save / View Details action row (Epic 42 / 42-7)", async () => {
    openFor("好");

    render(
      <MemoryRouter>
        <WordPopover explainSlot={<div data-testid="explain-probe" />} />
      </MemoryRouter>,
    );
    await screen.findByText("hǎo");

    const viewDetails = screen.getByRole("button", { name: "View Details" });
    const probe = screen.getByTestId("explain-probe");
    expect(
      viewDetails.compareDocumentPosition(probe) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("dialog", { name: DIALOG_NAME })).toContainElement(probe);
  });

  it("renders the glyph from the store before the lookup settles", () => {
    openFor("好");
    mocks.fetchWordLookup.mockReturnValue(new Promise(() => {}));

    renderPopover();

    expect(screen.getByText("好")).toBeInTheDocument();
    expect(screen.queryByText("hǎo")).not.toBeInTheDocument();
  });

  it("shows pinyin, tone numbers and gloss from the lookup", async () => {
    openFor("好");

    renderPopover();

    expect(await screen.findByText("hǎo")).toBeInTheDocument();
    expect(screen.getByText("good; fine")).toBeInTheDocument();
    expect(mocks.fetchWordLookup).toHaveBeenCalledWith("好");
  });

  it("renders tone numbers for every syllable", async () => {
    mocks.fetchWordLookup.mockResolvedValue({
      ...HAO,
      glyph: "你好",
      pinyin: "nǐ hǎo",
      toneNumbers: [3, 3],
    });
    openFor("你好");

    renderPopover();

    expect(await screen.findByText("Tones 3 3")).toBeInTheDocument();
  });

  it("moves focus into the dialog on open (WCAG 2.4.3)", () => {
    openFor("好");
    mocks.fetchWordLookup.mockReturnValue(new Promise(() => {}));

    renderPopover();

    expect(screen.getByRole("dialog", { name: DIALOG_NAME })).toHaveFocus();
  });

  it("closes on Escape", async () => {
    openFor("好");

    renderPopover();
    await screen.findByText("hǎo");
    await userEvent.keyboard("{Escape}");

    expect(useReadingStore.getState().popover.glyph).toBeNull();
  });

  it("returns focus to the trigger on close", async () => {
    // Simulate a focused word trigger in the reading text before the popover opens.
    const trigger = document.createElement("button");
    trigger.textContent = "好";
    document.body.appendChild(trigger);
    trigger.focus();
    expect(trigger).toHaveFocus();

    openFor("好");
    mocks.fetchWordLookup.mockReturnValue(new Promise(() => {}));

    const { unmount } = renderPopover();

    // Focus moved away from the trigger into the dialog.
    expect(trigger).not.toHaveFocus();
    expect(screen.getByRole("dialog", { name: DIALOG_NAME })).toHaveFocus();

    // Closing the popover unmounts the component → focus returns to the trigger.
    useReadingStore.getState().closePopover();
    unmount();

    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it("closes popover on backdrop click", async () => {
    openFor("好");
    mocks.fetchWordLookup.mockReturnValue(new Promise(() => {}));

    renderPopover();

    // The backdrop is decorative (aria-hidden), so it has no role to query: assert it is
    // the hidden scrim and that a click on it closes the popover.
    const backdrop = document.querySelector<HTMLElement>(".word-popover__backdrop");
    expect(backdrop).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(backdrop as HTMLElement);
    expect(useReadingStore.getState().popover.glyph).toBeNull();
  });

  describe("empty and error states", () => {
    it("shows 'No definition yet' when the glyph has no word row", async () => {
      mocks.fetchWordLookup.mockResolvedValue(null);
      openFor("喜欢");

      renderPopover();

      expect(await screen.findByText("No definition yet")).toBeInTheDocument();
    });

    it("shows an alert with retry on a lookup failure, and retry asks again", async () => {
      mocks.fetchWordLookup.mockRejectedValueOnce(new Error("boom"));
      openFor("好");

      renderPopover();

      expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this word.");
      mocks.fetchWordLookup.mockResolvedValueOnce(HAO);
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByText("hǎo")).toBeInTheDocument();
      expect(mocks.fetchWordLookup).toHaveBeenCalledTimes(2);
    });

    it("shows the offline copy when the lookup fails with a network error", async () => {
      mocks.fetchWordLookup.mockRejectedValueOnce({ code: "ERR_NETWORK" });
      openFor("好");

      renderPopover();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "You are offline. Word details need a connection.",
      );
    });
  });

  describe("save", () => {
    it("saves by the lookup's wordId; the client sends no dimension", async () => {
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => expect(mocks.saveWord).toHaveBeenCalledWith("w_hao"));
      expect(mocks.saveWord).toHaveBeenCalledTimes(1);
    });

    it("shows the sign-in link on a 401 save and keeps Save available for retry", async () => {
      mocks.saveWord.mockRejectedValueOnce({ response: { status: 401 } });
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(
        await screen.findByRole("link", { name: "Sign in to save this word" }),
      ).toHaveAttribute("href", login_page);
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    });

    it.each([400, 404])(
      "announces a %i save failure with the save-error alert and re-enables Save",
      async (status) => {
        mocks.saveWord.mockRejectedValueOnce({ response: { status } });
        openFor("好");
        renderPopover();
        await screen.findByText("hǎo");

        await userEvent.click(screen.getByRole("button", { name: "Save" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
          "Could not save this word. Try again.",
        );
        expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
      },
    );

    it("announces success with role=status and disables Save; a second click is ignored", async () => {
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(await screen.findByRole("status")).toHaveTextContent("Added to your review queue.");
      const saved = screen.getByRole("button", { name: "Saved" });
      expect(saved).toBeDisabled();

      await userEvent.click(saved);
      expect(mocks.saveWord).toHaveBeenCalledTimes(1);
    });

    it("announces a failure with role=alert and re-enables Save for retry", async () => {
      mocks.saveWord.mockRejectedValueOnce(new Error("server"));
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Could not save this word. Try again.",
      );
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    });

    it("shows the offline copy when the save fails with a network error", async () => {
      mocks.saveWord.mockRejectedValueOnce({ code: "ERR_NETWORK" });
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "You are offline. Save when you reconnect.",
      );
    });

    it("keeps Save disabled for a guest with a sign-in prompt", async () => {
      mocks.auth.isAuthenticated = false;
      mocks.fetchWordLookup.mockResolvedValue({ ...HAO, saveDimension: null });
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
      expect(screen.getByRole("link", { name: "Sign in to save" })).toBeInTheDocument();
    });

    it("asks a signed-in learner with no track to choose one, never to sign in", async () => {
      mocks.fetchWordLookup.mockResolvedValue({ ...HAO, saveDimension: null });
      openFor("好");
      renderPopover();
      await screen.findByText("hǎo");

      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
      expect(screen.queryByRole("link", { name: "Sign in to save" })).toBeNull();
      expect(screen.getByRole("link", { name: /Choose your learning goal/ })).toBeInTheDocument();
    });

    it("disables Save when there is no word row to save", async () => {
      mocks.fetchWordLookup.mockResolvedValue(null);
      openFor("喜");
      renderPopover();
      await screen.findByText("No definition yet");

      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });
  });

  describe("TTS replay", () => {
    it("replays the glyph through the shared audio hook", async () => {
      openFor("好");
      renderPopover();

      await userEvent.click(screen.getByRole("button", { name: "Replay pronunciation" }));

      expect(mocks.play).toHaveBeenCalledWith("好");
    });

    it("hides the replay control when there is no audio source", () => {
      mocks.audio.error = "no source";
      openFor("好");
      mocks.fetchWordLookup.mockReturnValue(new Promise(() => {}));

      renderPopover();

      expect(
        screen.queryByRole("button", { name: "Replay pronunciation" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("View Details hub hand-off", () => {
    it("opens the CHARACTER hub for a single hanzi the word API has no row for", async () => {
      mocks.fetchWordLookup.mockResolvedValue(null);
      openFor("喜");

      renderPopover();
      await screen.findByText("No definition yet");
      await userEvent.click(screen.getByRole("button", { name: /view details/i }));

      expect(mocks.openHub).toHaveBeenCalledWith({
        entityType: "character",
        entityId: "喜",
        label: undefined,
      });
    });

    it("opens the WORD hub for a multi-character token", async () => {
      mocks.fetchWordLookup.mockResolvedValue(null);
      openFor("喜欢");

      renderPopover();
      await screen.findByText("No definition yet");
      await userEvent.click(screen.getByRole("button", { name: /view details/i }));

      expect(mocks.openHub).toHaveBeenCalledWith({
        entityType: "word",
        entityId: "喜欢",
        label: undefined,
      });
    });

    it("opens the WORD hub for a single hanzi that has a word record", async () => {
      openFor("好");

      renderPopover();
      await screen.findByText("hǎo");
      await userEvent.click(screen.getByRole("button", { name: /view details/i }));

      expect(mocks.openHub).toHaveBeenCalledWith({
        entityType: "word",
        entityId: "好",
        label: "hǎo",
      });
    });
  });
});
