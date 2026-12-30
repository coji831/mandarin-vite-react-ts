/**
 * @file ReadersPage.tsx
 * @description The reader (Epic 54 / Story 54-3), at `/read/:passageId`. The list is ReadListPage.
 *
 * Data flow: `usePassageDetail` loads the text; the shared AudioManager plays it through the
 * readers-owned passage audio behavior; `readingStore` holds the position, the pinyin toggle and
 * the open word; `WordSheet` (epic 51) opens a tapped word, and the Explain disclosure rides in its
 * slot. A word's "Character X" buttons open `CharacterSheet` (Epic 54 / Story 54-4); focus returns to
 * the word when the sheets close. "Finish reading" is the only action that marks a text finished
 * (`useFinishPassage`).
 *
 * The reader no longer changes its look by server mode: "Show pinyin" is one control, offered to
 * every reader and off at each open. Generation, bookmarks, recommendations, the readiness panel,
 * the coachmark and the handwriting badge are not on this screen.
 *
 * Access: open for every visitor. A guest reads and taps words; "Finish reading" just returns.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageShell, PageStack } from "shared/components";
import { read_page } from "shared/constants";
import { useAudioManager, useHideMenu } from "shared/hooks";
import type { AudioBehavior, PlayableItem } from "shared/audio";
import { useAudioStore } from "shared/store";
import {
  buildPassageAudioBehavior,
  CharacterSheet,
  PLAYBACK_SPEEDS,
  ReadingView,
  useAutoSaveProgress,
  useFinishPassage,
  usePassageDetail,
  useReadingStore,
} from "../../../features/readers";
import { useAuth } from "../../../features/auth";
import { ExplainSlot } from "../../../features/explain";
import { WordSheet } from "../../../features/session";
import type { WordSource } from "../../../features/session";

/** The open character sheet: the character and the word it was opened from. */
type CharacterSheetState = { glyph: string; source: WordSource };

/** Stable empty items reference: a mount without a passage clears the manager's items. */
const EMPTY_ITEMS: PlayableItem[] = [];

export function ReadersPage() {
  useHideMenu();
  const navigate = useNavigate();
  const { passageId } = useParams<{ passageId?: string }>();
  const { isAuthenticated } = useAuth();

  const popover = useReadingStore((s) => s.popover);
  const openPopover = useReadingStore((s) => s.openPopover);
  const closePopover = useReadingStore((s) => s.closePopover);
  const setPassageId = useReadingStore((s) => s.setPassageId);
  const setMode = useReadingStore((s) => s.setMode);
  const setCurrentSentence = useReadingStore((s) => s.setCurrentSentence);
  const restoreSession = useReadingStore((s) => s.restoreSession);
  const setIsAuthenticated = useReadingStore((s) => s.setIsAuthenticated);
  const pinyinVisible = useReadingStore((s) => s.pinyinVisible);
  const setPinyinVisible = useReadingStore((s) => s.setPinyinVisible);

  const [showMeaning, setShowMeaning] = useState(false);
  const [restoredSentence, setRestoredSentence] = useState<number | null>(null);
  const [characterSheet, setCharacterSheet] = useState<CharacterSheetState | null>(null);
  /** The word token focused when the first sheet opened; focus returns there on the last close. */
  const wordTrigger = useRef<HTMLElement | null>(null);

  useAutoSaveProgress();

  // The route is the source of truth for the session; the store mirrors it.
  useEffect(() => {
    setPassageId(passageId ?? null);
    setMode("reading");
  }, [passageId, setPassageId, setMode]);

  useEffect(() => {
    setIsAuthenticated(isAuthenticated);
  }, [isAuthenticated, setIsAuthenticated]);

  const { passage, isLoading, hasError, retry } = usePassageDetail(passageId ?? null);

  // Each open starts with "Show pinyin" and "Show meaning" off, and restores the saved sentence once.
  useEffect(() => {
    if (!passageId) return;
    setPinyinVisible(false);
    setShowMeaning(false);
    setRestoredSentence(null);
    let cancelled = false;
    void restoreSession(passageId).then(() => {
      if (!cancelled) setRestoredSentence(useReadingStore.getState().currentSentence);
    });
    return () => {
      cancelled = true;
    };
  }, [passageId, restoreSession, setPinyinVisible]);

  // Audio: the shared manager plays the passage through the readers-owned behavior.
  const isReading = Boolean(passageId) && passage !== null;
  const audioBehavior = useMemo<AudioBehavior | undefined>(() => {
    if (!isReading || !passage || !passageId) return undefined;
    return buildPassageAudioBehavior({ passageId, sentences: passage.sentences });
  }, [isReading, passage, passageId]);

  const audio = useAudioManager({
    behavior: audioBehavior,
    items: isReading ? undefined : EMPTY_ITEMS,
  });
  const { status: audioStatus, currentIndex: audioIndex, error: audioError } = audio;
  const { play, pause, restart, setRate } = audio;

  // Pause while a word or character sheet is open; resume from the same sentence when it closes.
  const sheetOpen = popover.glyph !== null || characterSheet !== null;
  const wasPlayingBeforeSheet = useRef(false);
  useEffect(() => {
    if (sheetOpen) {
      if (audioStatus === "playing") {
        wasPlayingBeforeSheet.current = true;
        pause();
      }
    } else if (wasPlayingBeforeSheet.current) {
      wasPlayingBeforeSheet.current = false;
      if (audioIndex !== null) restart();
    }
  }, [sheetOpen, audioStatus, pause, restart, audioIndex]);

  // Pause when the tab is hidden.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && useAudioStore.getState().status === "playing") pause();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [pause]);

  const handleTogglePlay = () => {
    if (audioStatus === "playing") {
      pause();
    } else if (audioStatus === "paused") {
      restart();
    } else {
      play();
    }
  };

  /** Slower: the slowest speed, from the current sentence (plays if it was not playing). */
  const handleSlower = () => {
    // The slowest speed is the first entry of the shared list (read at call time: the barrel is circular).
    setRate(PLAYBACK_SPEEDS[0]);
    play();
  };

  const { status: finishStatus, finish } = useFinishPassage(passageId ?? null, isAuthenticated);

  const handleBack = () => {
    navigate(read_page);
  };

  const handleFinish = async () => {
    if (await finish()) navigate(read_page);
  };

  const handleWordOpen = (glyph: string, rect: DOMRect) => {
    if (!sheetOpen) {
      const active = document.activeElement;
      wordTrigger.current = active instanceof HTMLElement ? active : null;
    }
    openPopover(glyph, rect);
  };

  /** A character replaces the word sheet; the word sheet closes first. */
  const handleOpenCharacter = (character: string, source: WordSource) => {
    closePopover();
    setCharacterSheet({ glyph: character, source });
  };

  /** Close returns to the text: focus goes back to the word that opened the sheets. */
  const handleCloseCharacter = () => {
    setCharacterSheet(null);
    const trigger = wordTrigger.current;
    requestAnimationFrame(() => {
      if (trigger?.isConnected) trigger.focus();
    });
  };

  // The paper register is the reading surface. Loading and error stay on the instrument plane.
  const isReadingContent = passage !== null && !hasError;

  return (
    <PageShell archetype="detail" surface={isReadingContent ? "paper" : "instrument"}>
      <PageStack size="default">
        <ReadingView
          passage={passage}
          isLoading={isLoading}
          hasError={hasError}
          onRetry={retry}
          onBack={handleBack}
          showPinyin={pinyinVisible}
          onShowPinyinChange={setPinyinVisible}
          showMeaning={showMeaning}
          onShowMeaningChange={setShowMeaning}
          activeSentence={audioIndex}
          isPlaying={audioStatus === "playing"}
          isAudioLoading={audioStatus === "loading"}
          audioUnavailable={audioError !== null}
          onTogglePlay={handleTogglePlay}
          onSlower={handleSlower}
          onWordOpen={handleWordOpen}
          onSentenceVisible={setCurrentSentence}
          restoreToSentence={restoredSentence}
          onFinish={handleFinish}
          isFinishing={finishStatus === "saving"}
          finishFailed={finishStatus === "error"}
        />

        {popover.glyph && (
          <WordSheet
            isOpen
            glyph={popover.glyph}
            onClose={closePopover}
            recordReveal={isAuthenticated}
            renderExplain={(wordId) =>
              passage ? (
                <ExplainSlot
                  key={wordId}
                  subject={{ contentId: wordId, kind: "word", level: passage.hskLevel }}
                />
              ) : null
            }
            onOpenCharacter={handleOpenCharacter}
          />
        )}

        {characterSheet && (
          <CharacterSheet
            isOpen
            glyph={characterSheet.glyph}
            source={characterSheet.source}
            onClose={handleCloseCharacter}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
