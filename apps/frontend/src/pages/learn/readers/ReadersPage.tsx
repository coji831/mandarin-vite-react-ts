/**
 * @file ReadersPage.tsx
 * @description Page container for one reading session (Epic 54 / Story 54-2 moved the
 * list to ReadListPage):
 *
 *   /read/:passageId   → reading one   (`detail` / Focus, PAPER register)
 *
 * The reading session used to be a mode inside the library page, which meant it
 * had no address, no Focus chrome and no end. A reading session now has a URL, a
 * collapsed rail and a recessed top bar (pageChrome's `/read/` entry),
 * and `PageShell surface="paper"` paints the reading register — the ADR-012
 * declaration that until now had no call sites.
 *
 * Data flow is unchanged: hooks fetch, `readingStore` holds progress, the shared
 * AudioManager plays (guests and users share ONE audio path — the audio route is
 * optionalAuth).
 *
 * Access: OPEN for every visitor (Story 25-3 / A25 — BM-1 §3). Phase is
 * sequencing metadata only, never a prerequisite.
 */
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LEARNING_TRACKS } from "@mandarin/shared-constants";
import { ErrorScreen, LoadingScreen, PageShell, PageStack } from "shared/components";
import { read_page } from "shared/constants";
import { useAudioManager } from "shared/hooks";
import type { AudioBehavior, PlayableItem } from "shared/audio";
import {
  buildPassageAudioBehavior,
  ReadingView,
  SentenceDisplay,
  WordPopover,
  usePassages,
  usePassageDetail,
  useReadingStore,
  usePivotStatus,
  PivotPreviewPanel,
  pickDrillGlyph,
  useWordLookup,
} from "../../../features/readers";
import type { PlaybackSpeed } from "../../../features/readers";
import { useAuth } from "../../../features/auth";
import { ExplainSlot } from "../../../features/explain";

/** Stable empty items reference for the non-reading (library) mount. */
const EMPTY_ITEMS: PlayableItem[] = [];

const LIBRARY_PATH = read_page;

export function ReadersPage() {
  const navigate = useNavigate();
  const { passageId } = useParams<{ passageId?: string }>();
  const isReadingRoute = Boolean(passageId);

  // Store selectors (reading session state)
  const popover = useReadingStore((s) => s.popover);
  const openPopover = useReadingStore((s) => s.openPopover);
  const setPassageId = useReadingStore((s) => s.setPassageId);
  const setMode = useReadingStore((s) => s.setMode);

  // Story 21.7: Progress selectors
  const setCurrentSentence = useReadingStore((s) => s.setCurrentSentence);
  const markCompleted = useReadingStore((s) => s.markCompleted);
  const setIsAuthenticated = useReadingStore((s) => s.setIsAuthenticated);

  // Auth context
  const { isAuthenticated } = useAuth();

  // The ROUTE is the source of truth for the session (a session is a location,
  // not a mode flag); the store mirrors it so progress and audio can read it.
  useEffect(() => {
    setPassageId(passageId ?? null);
    setMode(isReadingRoute ? "reading" : "library");
  }, [passageId, isReadingRoute, setPassageId, setMode]);

  // Sync auth state to readingStore
  useEffect(() => {
    setIsAuthenticated(isAuthenticated);
  }, [isAuthenticated, setIsAuthenticated]);

  const {
    passage,
    isLoading: readLoading,
    hasError: readError,
    retry: readRetry,
  } = usePassageDetail(passageId ?? null);

  // The next text is in the same level as this one. Only the reader uses this list now.
  const { passages } = usePassages(passage?.hskLevel);

  // Pivot (Epic 40 / Story 40-6): the server status decides whether to offer the
  // clean-hanzi preview. The mode itself still comes from the passage response.
  // A guest is never asked, so the reader stays pre-pivot for them.
  const pivot = usePivotStatus(isAuthenticated && isReadingRoute);
  // Story 40-7: the 0% Handwriting Badge and the IME drill are Fast Casual surfaces only.
  // The track comes from the server status, so a guest and a learner without a
  // PhaseGate (track null) see neither.
  const isFastCasual = pivot.status?.track === LEARNING_TRACKS.FAST_CASUAL;
  const imeDrillGlyph = isFastCasual && passage ? pickDrillGlyph(passage.sentences) : null;
  // Epic 42 / 42-7: the Explain slot explains the WORD the reader has selected. The popover
  // lookup resolves the glyph to its word id; no selected word (or an unknown glyph) means no slot.
  const selectedWordLookup = useWordLookup(popover.glyph ?? "");
  const selectedWordId =
    selectedWordLookup.status === "ready" ? selectedWordLookup.data?.wordId : undefined;
  const [pivotPreviewDismissed, setPivotPreviewDismissed] = useState(false);

  /** Confirm the preview: acknowledge, then reload the passage so its mode is the server's. */
  const acknowledgePivot = pivot.acknowledge;
  const handleConfirmPivot = useCallback(async () => {
    const acknowledged = await acknowledgePivot();
    if (acknowledged) readRetry();
  }, [acknowledgePivot, readRetry]);

  // Audio — shared AudioManager + readers-owned passage AUDIO BEHAVIOR (Phase D1 → 2)
  const isReading = isReadingRoute && !!passage;

  const audioBehavior = useMemo<AudioBehavior | undefined>(() => {
    if (!isReading || !passage || !passageId) return undefined;
    return buildPassageAudioBehavior({
      passageId,
      sentences: passage.sentences,
    });
  }, [isReading, passage, passageId]);

  const audio = useAudioManager({
    behavior: audioBehavior,
    // Library mount → clear the manager's items (bumps playId → aborts any
    // in-flight reading session). The behavior path handles the reading mount.
    items: isReading ? undefined : EMPTY_ITEMS,
  });

  // Destructure the stable snapshot + commands so callbacks keep primitive deps.
  const { status: audioStatus, currentIndex: audioIndex, hasCompleted } = audio;
  const { play, pause, restart, stop, setRate } = audio;

  /**
   * The next passage is a real destination now that reading is a route: the
   * completion CTA moves forward inside the same filtered list instead of
   * dumping the learner back into the grid.
   */
  const nextPassage = useMemo(() => {
    if (!passageId) return null;
    const index = passages.findIndex((p) => p.id === passageId);
    if (index < 0) return null;
    return passages[index + 1] ?? null;
  }, [passageId, passages]);

  // Handlers
  const handleBack = () => {
    setCurrentSentence(0);
    navigate(LIBRARY_PATH);
  };

  const handleNextPassage = () => {
    if (!nextPassage) return;
    setCurrentSentence(0);
    navigate(`${LIBRARY_PATH}/${nextPassage.id}`);
  };

  /** Transport: play/pause toggle via the shared manager. */
  const handleTogglePlay = useCallback(() => {
    if (audioStatus === "playing") {
      pause();
    } else if (audioStatus === "paused") {
      restart();
    } else {
      play();
    }
  }, [audioStatus, pause, restart, play]);

  const handleSpeedChange = useCallback(
    (speed: PlaybackSpeed) => {
      setRate(speed);
    },
    [setRate],
  );

  /** Per-sentence audio → single-sentence play through the manager (no auto-advance). */
  const handleSentencePlay = useCallback(
    (index: number) => {
      play(index, "single");
    },
    [play],
  );

  /**
   * Completion detection: the manager's `completed` event, mirrored into the
   * shared audioStore `hasCompleted` snapshot. Idempotent (Set-based store).
   */
  useEffect(() => {
    if (hasCompleted && passageId) {
      markCompleted(passageId);
    }
  }, [hasCompleted, passageId, markCompleted]);

  /**
   * Popover pause/resume: pause while the word popover is open, resume from the
   * same sentence when it closes.
   */
  const wasPlayingBeforePopover = useRef(false);
  useEffect(() => {
    if (popover.glyph) {
      if (audioStatus === "playing") {
        wasPlayingBeforePopover.current = true;
        pause();
      }
    } else if (wasPlayingBeforePopover.current) {
      wasPlayingBeforePopover.current = false;
      if (audioIndex !== null) {
        restart();
      }
    }
  }, [popover.glyph, audioStatus, pause, restart, audioIndex]);

  /** Page Visibility API: pause when hidden. */
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && audioStatus === "playing") {
        pause();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [audioStatus, pause]);

  const handlePopoverOpen = (glyph: string, rect: DOMRect) => {
    openPopover(glyph, rect);
  };

  /** Mark completed when the final sentence is reached. Idempotent. */
  const handleComplete = useCallback(() => {
    if (passageId) {
      markCompleted(passageId);
    }
  }, [passageId, markCompleted]);

  // ── Reading session: detail measure + the paper register ────────────────
  // The paper register is the READING surface. A loading frame or an error
  // frame is not reading, and the instrument components that render them
  // (ErrorScreen / Skeleton) carry dark-register ink that fails contrast on
  // paper — so those two states stay on the instrument plane.
  const isReadingContent = Boolean(passage) && !readError;
  // Preview only when the server says eligible and unacknowledged. A status
  // error shows a retry instead; loading, guest and not-eligible show nothing.
  // An acknowledgment failure has its own panel: its retry re-sends the acknowledgment,
  // not a status reload, and the status stays as loaded.
  const pivotPanel =
    pivot.state === "error" ? (
      <PivotPreviewPanel state="error" onRetry={pivot.retry} />
    ) : pivot.acknowledgeFailed ? (
      <PivotPreviewPanel state="acknowledge-error" onRetry={handleConfirmPivot} />
    ) : pivot.needsPreview && !pivotPreviewDismissed ? (
      <PivotPreviewPanel
        state="preview"
        confirming={pivot.acknowledging}
        onConfirm={handleConfirmPivot}
        onDismiss={() => setPivotPreviewDismissed(true)}
      />
    ) : null;
  return (
    <PageShell archetype="detail" surface={isReadingContent ? "paper" : "instrument"}>
      <PageStack size="default">
        {readError ? (
          <ErrorScreen
            error="Failed to load this passage. Please try again."
            onRetry={readRetry}
            title="Unable to load passage"
          />
        ) : !passage ? (
          <LoadingScreen message={readLoading ? "Loading passage…" : "Passage unavailable"} />
        ) : (
          <>
            {pivotPanel}
            <ReadingView
              passage={passage}
              showHandwritingBadge={isFastCasual}
              imeDrillGlyph={imeDrillGlyph}
              surface="paper"
              onBack={handleBack}
              isLoading={false}
              hasError={false}
              onRetry={readRetry}
              onTogglePlay={handleTogglePlay}
              onStop={stop}
              onSpeedChange={handleSpeedChange}
              onComplete={handleComplete}
              onFinish={handleComplete}
              onSentenceVisible={setCurrentSentence}
              onNextPassage={nextPassage ? handleNextPassage : undefined}
              nextPassageTitle={nextPassage?.title}
            >
              {passage.sentences.map((sentence, index) => (
                <div key={sentence.index} className="flex-col">
                  <SentenceDisplay
                    sentence={sentence}
                    mode={passage.mode}
                    onPopoverOpen={handlePopoverOpen}
                    onPlay={handleSentencePlay}
                  />
                  {/* Paper reads as prose: no hairline between sentences
                      (the sheet's own rhythm carries the break). */}
                  {index < passage.sentences.length - 1 && (
                    <span className="reading-view__sentence-rule" aria-hidden="true" />
                  )}
                </div>
              ))}
            </ReadingView>
          </>
        )}

        {/* WordPopover — reads glyph and position from readingStore. The Explain slot
              renders inside it, below the action row (Epic 42 / 42-7). */}
        {popover.glyph && (
          <WordPopover
            explainSlot={
              selectedWordId && passage ? (
                <ExplainSlot
                  key={selectedWordId}
                  subject={{ contentId: selectedWordId, kind: "word", level: passage.hskLevel }}
                />
              ) : undefined
            }
          />
        )}
      </PageStack>
    </PageShell>
  );
}
