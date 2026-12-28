/**
 * @file WordPopover.tsx
 * @description Inline popover near the tapped word — the glance-tier reveal of one
 * token. Shows the glyph, pinyin with tone numbers, the English gloss and a TTS
 * replay; a one-tap Save adds the word to the review queue; and a "View Details"
 * button escalates to the lexical hub PEEK (a sheet over the passage, not a
 * navigation — ADR-014).
 * Story 21.4: Reading UI + LexicalHub Phase 1
 * Story 21.x: Migrated onOpenHub prop → direct Zustand hubStore access.
 * Phase 4: Reads glyph, position, and closePopover from readingStore.
 * Epic 39 / Story 39-5: Pinyin, tones and gloss come from the reader lookup
 *   (`GET /v1/readers/words/:glyph`), not from the passage payload, so every render
 *   mode reveals them. Save uses the lookup's `wordId` and server-derived
 *   `saveDimension`; a guest (`saveDimension` null) sees Save disabled with a
 *   sign-in prompt. Data flows through `useWordLookup` and `useSaveWord`; this
 *   component calls no HTTP.
 *
 * Entity typing (regression fix, epic-25): a tapped token is not always a WORD. A
 * single hanzi with no word row used to be sent as `entityType: "word"`
 * (a word hub page → `GET /words/喜` → 404). It now opens the character hub,
 * which always renders; a token the word API returns detail for still opens the
 * word hub.
 *
 * States: loading (skeleton on pinyin and gloss; glyph and TTS available at once),
 * ready, empty ("No definition yet"), error and offline (role="alert" with retry).
 * Save: default, saving, saved (role="status"), save-error, offline and
 *   unauthorized (role="alert"; unauthorized shows the sign-in link).
 *
 * Focus (WCAG 2.4.3): the dialog takes focus on open, Escape closes, and focus
 * returns to the tapped token on close.
 *
 * Epic 42 / Story 42-7: `explainSlot` renders as the LAST block of the popover body, below
 *   the Save / View Details action row. The popover is a fixed overlay, so a slot placed in
 *   the reader flow sat underneath it and the pointer hit Save instead of the Explain trigger.
 *   Placing the slot after the action row keeps every control in the popover from covering it.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Button, Icon, Skeleton, TextLink } from "@coji831/spine-react";
import { Link, useLocation } from "react-router-dom";
import { start_page, login_page } from "shared/constants";
import { openHub } from "shared/store";
import { useAudioItemPlayback, useHanzi } from "shared/hooks";
import { useReadingStore } from "../stores";
import { useRecordReveal, useSaveWord, useWordLookup } from "../hooks";
import { useAuth } from "../../auth";
import "./WordPopover.css";

/** Exactly one Han character (surrogate-pair safe). */
const SINGLE_HAN_CHARACTER = /^\p{Script=Han}$/u;

export function WordPopover({ explainSlot }: { explainSlot?: ReactNode } = {}) {
  const location = useLocation();
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const glyph = useReadingStore((s) => s.popover.glyph);
  const position = useReadingStore((s) => s.popover.position);
  const closePopover = useReadingStore((s) => s.closePopover);

  // `displayGlyph` stays simplified for lookup, TTS and the hub; only painted text converts.
  const displayGlyph = glyph ?? "";
  const { text, lang } = useHanzi();
  const lookup = useWordLookup(displayGlyph);
  const word = lookup.data;
  // Epic 40 / Story 40-4: log the reveal tap once the word id is known. Best-effort;
  // the popover renders the same whether or not the log lands. The route requires
  // auth, so a guest makes no reveal request (no 401 into the auth-refresh interceptor).
  const { isAuthenticated } = useAuth();
  useRecordReveal(word?.wordId ?? null, isAuthenticated);
  // Save is enabled only when the lookup grants a save dimension (a signed-in learner
  // with a track). The dimension itself is never sent: the server derives it.
  const saveAllowed = word !== null && word.saveDimension !== null;
  const save = useSaveWord(word?.wordId ?? null, saveAllowed);
  const tts = useAudioItemPlayback();
  const [adjustedPos, setAdjustedPos] = useState({ top: 0, left: 0 });

  // Move focus into the dialog on open (WCAG 2.4.3); return it to the trigger on close.
  // The popover is mounted conditionally ({popover.glyph && <WordPopover />}), so mount
  // happens right after the word is tapped and unmount when the popover closes.
  useEffect(() => {
    triggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    popoverRef.current?.focus();
    return () => {
      const trigger = triggerRef.current;
      if (trigger && document.contains(trigger)) {
        trigger.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (!popoverRef.current) return;

    const popover = popoverRef.current;
    const rect = popover.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    const popoverTop = position?.y ?? 0;
    const popoverLeft = position?.x ?? 0;
    let { top, left } = { top: popoverTop, left: popoverLeft };

    // Adjust horizontal: if near right edge, position left of word
    if (left + rect.width > viewportW - 16) {
      left = viewportW - rect.width - 16;
    }
    if (left < 16) {
      left = 16;
    }

    // Adjust vertical: if near bottom edge, position above the word
    if (top + rect.height > viewportH - 16) {
      top = popoverTop - rect.height - 8;
    }
    if (top < 16) {
      top = 16;
    }

    setAdjustedPos({ top, left });
  }, [position?.x, position?.y]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopover();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closePopover]);

  const viewDetailHandler = () => {
    // A single hanzi the word API has no row for has no word hub to open — the
    // character hub always renders, so prefer it instead of emitting a 404 route.
    const opensCharacterHub = SINGLE_HAN_CHARACTER.test(displayGlyph) && word === null;

    // The glance tier hands over to the peek: the sheet opens OVER the passage
    // (the origin is never dismantled), so this popover must stand down rather
    // than leave two surfaces showing the same word.
    closePopover();

    openHub({
      entityType: opensCharacterHub ? "character" : "word",
      entityId: displayGlyph,
      label: word?.pinyin || undefined,
    });
  };

  const isSaving = save.state === "saving";
  const isSaved = save.state === "saved";
  // A null dimension means a guest, or a signed-in learner with no track yet.
  const isGuest = !isAuthenticated && word !== null && word.saveDimension === null;
  const needsTrack = isAuthenticated && word !== null && word.saveDimension === null;
  const saveDisabled = !saveAllowed || isSaving || isSaved;

  return (
    <>
      {/* Backdrop to capture outside clicks */}
      <div
        className="word-popover__backdrop fixed bg-transparent inset-0"
        onClick={closePopover}
        aria-hidden="true"
      />

      <Box
        variant="elevated"
        padding="md"
        className="word-popover flex-col gap-sm animate-fade-in border-1 border-primary-border"
        ref={popoverRef}
        tabIndex={-1}
        style={{
          position: "fixed",
          top: `${adjustedPos.top}px`,
          left: `${adjustedPos.left}px`,
        }}
        role="dialog"
        aria-label={`Word details: ${text(displayGlyph)}`}
      >
        {/* Close button */}
        <button
          type="button"
          className="word-popover__close btn-base btn-close"
          onClick={closePopover}
          aria-label="Close popover"
        >
          ×
        </button>

        {/* Hero: glyph and the TTS replay, available while the lookup is pending */}
        <div className="word-popover__hero text-center py-xs">
          <span lang={lang} className="word-popover__glyph font-3xl fw-700 text-primary lh-1 block">
            {text(displayGlyph)}
          </span>
          {!tts.error && (
            <div className="flex-center py-xs">
              <Button
                variant="ghost"
                size="sm"
                aria-label="Replay pronunciation"
                aria-busy={tts.isLoading || undefined}
                loading={tts.isLoading}
                onClick={() => tts.play(displayGlyph)}
              >
                <Icon size={16}>
                  <path d="M3 9h4l5-4v14l-5-4H3z" />
                  <path d="M16 9a4 4 0 0 1 0 6" />
                </Icon>
              </Button>
            </div>
          )}
        </div>

        {/* Pinyin, tone numbers and gloss */}
        <div className="word-popover__info flex-col gap-xs text-center py-xs">
          {lookup.status === "loading" && (
            <>
              <Skeleton variant="line" width="80px" height="16px" />
              <Skeleton variant="line" width="120px" height="14px" />
            </>
          )}

          {lookup.status === "ready" && word && (
            <>
              <span className="word-popover__pinyin font-md text-tertiary">
                {word.pinyin ?? ""}
              </span>
              {word.toneNumbers.length > 0 && (
                <span className="font-xs text-tertiary">
                  {`Tones ${word.toneNumbers.join(" ")}`}
                </span>
              )}
              <span className="word-popover__meaning font-sm text-secondary lh-1-4">
                {text(word.gloss ?? "")}
              </span>
            </>
          )}

          {lookup.status === "missing" && (
            <p className="font-sm text-secondary m-0">No definition yet</p>
          )}

          {(lookup.status === "error" || lookup.status === "offline") && (
            <div className="flex-col gap-xs" role="alert">
              <p className="font-sm text-secondary m-0">
                {lookup.status === "offline"
                  ? "You are offline. Word details need a connection."
                  : "Could not load this word."}
              </p>
              <Button variant="secondary" size="sm" onClick={lookup.retry}>
                Try again
              </Button>
            </div>
          )}
        </div>

        {/* Save and the hub link */}
        <div className="word-popover__cta flex-col gap-xs py-xs">
          <div className="flex-center gap-sm">
            <Button
              variant="primary"
              size="sm"
              onClick={save.save}
              disabled={saveDisabled}
              loading={isSaving}
              aria-busy={isSaving || undefined}
            >
              {isSaved ? "Saved" : "Save"}
            </Button>
            <Button variant="secondary" size="sm" onClick={viewDetailHandler}>
              View Details
            </Button>
          </div>

          {isGuest && (
            <p className="font-xs text-secondary text-center m-0">
              <TextLink asChild>
                <Link to={login_page}>Sign in to save</Link>
              </TextLink>
            </p>
          )}

          {needsTrack && (
            <p className="font-xs text-secondary text-center m-0">
              <TextLink asChild>
                <Link to={start_page} state={{ from: location.pathname + location.search }}>
                  Choose your learning goal to save words
                </Link>
              </TextLink>
            </p>
          )}

          {/* Status is always rendered so the announcement is not inserted with its text. */}
          <p role="status" className="font-xs text-secondary text-center m-0">
            {isSaved ? "Added to your review queue." : ""}
          </p>
          {save.state === "error" && (
            <p role="alert" className="font-xs text-center m-0">
              Could not save this word. Try again.
            </p>
          )}
          {save.state === "offline" && (
            <p role="alert" className="font-xs text-center m-0">
              You are offline. Save when you reconnect.
            </p>
          )}
          {save.state === "unauthorized" && (
            <p role="alert" className="font-xs text-secondary text-center m-0">
              <TextLink asChild>
                <Link to={login_page}>Sign in to save this word</Link>
              </TextLink>
            </p>
          )}
        </div>

        {/* Explain slot: below the action row so no popover control covers its trigger. */}
        {explainSlot}
      </Box>
    </>
  );
}
