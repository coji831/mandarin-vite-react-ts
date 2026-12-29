/**
 * @file SentenceDisplay.tsx
 * @description Renders one sentence with Chinese text and pinyin below.
 * Each word is tappable — unknown words are highlighted to indicate clickability.
 * Phase 2: Audio cursor read from audioStore directly — no audio props.
 * Phase D1: Reads the SHARED presentational audio store; the per-sentence audio
 *   button calls the parent's `onPlay(index)` which routes `play(index, "single")`
 *   through the shared AudioManager (no auto-advance). The old
 *   `pendingSingleIndex` store signal is gone.
 * VisFix: Per-sentence audio button replaces container tap-to-play — word taps
 *   only open the popover and never trigger audio.
 *
 * Rework (§2 close-out): the per-sentence transport reads the shared `Icon`
 * (play / pause), not an emoji. The word affordance is labelled for what it
 * does — "tap for word details" — instead of claiming the word is unknown:
 * `isKnown` is real API data, but it stays false for every token until the
 * backend resolves word ids, so "(unknown)" was a claim about the learner that
 * nothing measured.
 *
 * Only popover position flows through onPopoverOpen prop.
 * The "Open in Word Hub" button inside WordPopover handles hub navigation.
 */
import { memo, useCallback } from "react";
import { Button, Icon } from "shared/components";
import { useHanzi } from "shared/hooks";
import { useAudioStore } from "shared/store";
import { useReadingStore } from "../stores";
import { showsPills, showsPinyinTranscript } from "../constants/readerMode";
import type { ReaderMode } from "../types/api";
import "./SentenceDisplay.css";

export type SentenceWord = {
  glyph: string;
  isKnown: boolean;
  hskLevel?: number;
  pinyin?: string;
  /** Server-decided pill eligibility (Story 39-4). Only `true` earns a pill. */
  pillEligible?: boolean;
  pillRank?: number | null;
};

export type SentenceData = {
  index: number;
  text: string;
  /** Absent in clean_hanzi; the transcript line is not rendered without it. */
  pinyin?: string;
  /** English translation; null or absent when the passage has none. */
  translation?: string | null;
  words: SentenceWord[];
};

export type SentenceDisplayProps = {
  sentence: SentenceData;
  onPopoverOpen: (glyph: string, rect: DOMRect) => void;
  /**
   * Per-sentence play: parent routes `play(index, "single")` through the shared
   * AudioManager (single-sentence play — no auto-advance). Optional for stories.
   */
  onPlay?: (index: number) => void;
  /**
   * Server render mode (Story 39-4). Absent, null or unknown fails closed: no
   * Pinyin line and no pills.
   */
  mode?: ReaderMode | null;
};

/** Exactly one Han character (surrogate-pair safe). Single hanzi get the UI-FIX-05 tap floor. */
const SINGLE_HAN_CHARACTER = /^\p{Script=Han}$/u;

/** Punctuation characters set for fast lookup */
const PUNCTUATION_SET = new Set([
  // Chinese
  "。",
  "，",
  "、",
  "？",
  "！",
  "；",
  "：",
  "“",
  "”",
  "‘",
  "’",
  "（",
  "）",
  "【",
  "】",
  "《",
  "》",
  "—",
  "…",
  "·",
  "～",
  // English
  ".",
  ",",
  "?",
  "!",
  ";",
  ":",
  '"',
  "'",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "-",
  "_",
  "#",
  "@",
  "$",
  "%",
  "^",
  "&",
  "*",
  "+",
  "=",
  "|",
  "\\",
  "/",
  "<",
  ">",
  // Whitespace
  " ",
  "\t",
  "\n",
]);

function isPunctuation(glyph: string): boolean {
  for (const char of glyph) {
    if (!PUNCTUATION_SET.has(char)) return false;
  }
  return glyph.length > 0;
}

/**
 * One tappable token. `pill` is the inline pinyin annotation (rolling_preview
 * on a pillEligible token). It sits AFTER the hanzi, never above it, and is
 * never a ruby/rt element.
 */
function SentenceWord({
  word,
  pill,
  onPopoverOpen,
}: {
  word: SentenceWord;
  pill?: string;
  onPopoverOpen: (glyph: string, rect: DOMRect) => void;
}) {
  const { text, lang } = useHanzi();
  const shown = text(word.glyph);
  const isSingleHanzi = SINGLE_HAN_CHARACTER.test(word.glyph);
  const sizeClass = isSingleHanzi ? " sentence-word--single text-center" : "";
  const token = word.isKnown ? (
    <span
      className={`sentence-word sentence-word--known text-primary${sizeClass}`}
      aria-label={`${shown} (known)`}
    >
      {lang ? <span lang={lang}>{shown}</span> : shown}
    </span>
  ) : (
    <Button
      variant="inline-text"
      className={`sentence-word sentence-word--unknown${sizeClass}`}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        // Open popover at tap position
        onPopoverOpen(word.glyph, rect);
      }}
      aria-label={`${shown} — tap for word details`}
      title="Tap for word details"
    >
      {lang ? <span lang={lang}>{shown}</span> : shown}
    </Button>
  );

  if (pill === undefined) return token;
  return (
    <>
      {token}
      <span className="sentence-word__pill inline-block font-xs lh-normal text-secondary radius-sm whitespace-nowrap">
        {pill}
      </span>
    </>
  );
}

export const SentenceDisplay = memo(function SentenceDisplay({
  sentence,
  onPopoverOpen,
  onPlay,
  mode = null,
}: SentenceDisplayProps) {
  // Note: Raw <div> is intentional here. No Box variant matches the visual
  // contract of SentenceDisplay (no default bg/border, single-sided active border).
  const currentIndex = useAudioStore((s) => s.currentIndex);
  const status = useAudioStore((s) => s.status);
  const pinyinVisible = useReadingStore((s) => s.pinyinVisible);
  const isActive = currentIndex === sentence.index;
  // Story 39-4 mode gate: the transcript line and pills are offered only where
  // the server mode allows them. Fail closed on a null mode.
  const showTranscript = showsPinyinTranscript(mode) && pinyinVisible && Boolean(sentence.pinyin);
  const allowPills = showsPills(mode);
  const handlePlay = useCallback(() => {
    onPlay?.(sentence.index);
  }, [onPlay, sentence.index]);

  const sentenceNumber = sentence.index + 1;
  const isLoadingThis = isActive && status === "loading";
  const isPlayingThis = isActive && status === "playing";

  const containerClass = [
    "sentence-display",
    "transition-all",
    "flex-col",
    "gap-xs",
    "py-sm",
    isActive ? "sentence-display--active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={containerClass}
      data-sentence-index={sentence.index}
      aria-current={isActive ? "step" : undefined}
    >
      <div className="sentence-display__row flex-align-center gap-sm">
        {/* Chinese text with tappable words + pinyin */}
        <div className="sentence-display__body flex-col gap-xs flex-1">
          <div className="sentence-display__text font-xl lh-normal">
            {sentence.words.map((word, idx) => {
              // Punctuation renders as plain text — never tappable
              if (isPunctuation(word.glyph)) {
                return (
                  <span
                    key={`${word.glyph}-${idx}`}
                    className="sentence-word sentence-word--punct text-primary"
                  >
                    {word.glyph}
                  </span>
                );
              }

              // Pill: rolling_preview AND pillEligible AND a pinyin to show.
              const pill =
                allowPills && word.pillEligible === true && word.pinyin ? word.pinyin : undefined;

              return (
                <SentenceWord
                  key={`${word.glyph}-${idx}`}
                  word={word}
                  pill={pill}
                  onPopoverOpen={onPopoverOpen}
                />
              );
            })}
          </div>

          {/* Pinyin transcript — mode-gated (Story 39-4). Shown only in
              pinyin_assisted and rolling_preview, and only while the session
              toggle is on. clean_hanzi never renders it. */}
          {showTranscript && (
            <div
              className="sentence-display__pinyin font-sm text-secondary lh-1-4"
              aria-label="Pinyin"
            >
              {sentence.pinyin}
            </div>
          )}
        </div>

        {/* Per-sentence audio button */}
        <Button
          variant={isActive ? "control-active" : "ghost"}
          size="sm"
          onClick={handlePlay}
          aria-label={
            isActive ? `Replay sentence ${sentenceNumber}` : `Play sentence ${sentenceNumber}`
          }
          className="sentence-display__play-btn shrink-0"
        >
          {isLoadingThis ? (
            "…"
          ) : (
            <Icon name={isPlayingThis ? "pause" : "play"} size={16} aria-hidden />
          )}
        </Button>
      </div>
    </div>
  );
});
