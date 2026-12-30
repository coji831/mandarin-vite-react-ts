/**
 * @file ReadingView.tsx
 * @description The reader (Epic 54 / Story 54-3): one text, sentence by sentence, on the paper
 * register. Presentational: the page owns data, audio and the word sheet and passes them in.
 *
 * Frames: `reader` (Back, Show pinyin, words, Show meaning, Play / Pause, Slower, Finish reading),
 * `reader-loading` (Back, "Loading…") and `reader-error` (Back, "This text could not be loaded."
 * with Try again). Only "Finish reading" marks a text finished; reaching the last sentence or the
 * end of audio does not.
 *
 * The scroll position is observed against the viewport and reported as the current sentence, so
 * reopening an unfinished text returns there (restored by the page through `restoreToSentence`).
 */
import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Switch } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { SentenceDisplay, type SentenceData } from "./SentenceDisplay";
import "./ReadingView.css";

export interface PassageDetail {
  id: string;
  title: string;
  hskLevel: number;
  /** Real word count from the API. */
  wordCount?: number;
  /** Server render mode. Kept on the model; the reader's look does not depend on it. */
  mode?: string;
  sentences: SentenceData[];
}

export type ReadingViewProps = {
  /** The loaded text, or null while loading or after a failed load. */
  passage: PassageDetail | null;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onBack: () => void;

  /** "Show pinyin" (controlled; off at each open). */
  showPinyin: boolean;
  onShowPinyinChange: (visible: boolean) => void;
  /** "Show meaning" (controlled; reveals each sentence's translation). */
  showMeaning: boolean;
  onShowMeaningChange: (visible: boolean) => void;

  /** Sentence the audio is playing, or null. */
  activeSentence: number | null;
  /** The transport is playing (the Play control reads "Pause"). */
  isPlaying: boolean;
  isAudioLoading: boolean;
  /** Audio failed for this text ("Audio is not available right now."). */
  audioUnavailable: boolean;
  onTogglePlay: () => void;
  onSlower: () => void;

  /** A word was tapped; the page opens the word sheet. */
  onWordOpen: (glyph: string, rect: DOMRect) => void;
  /** Reported as the reader's position (the highest sentence on screen). */
  onSentenceVisible: (index: number) => void;
  /** Sentence to scroll to once, when an unfinished text is reopened. */
  restoreToSentence: number | null;

  /** "Finish reading" (the only way a text is marked finished). */
  onFinish: () => void;
  isFinishing: boolean;
  finishFailed: boolean;
};

export function ReadingView(props: ReadingViewProps) {
  const { passage, isLoading, hasError } = props;
  if (hasError) return <ReadingErrorState onBack={props.onBack} onRetry={props.onRetry} />;
  if (isLoading || !passage) return <ReadingLoadingState onBack={props.onBack} />;
  return <ReadingBody {...props} passage={passage} />;
}

function ReadingLoadingState({ onBack }: { onBack: () => void }) {
  return (
    <div className="w-full flex-col gap-md" role="status">
      <div className="flex-align-center gap-sm">
        <Button variant="secondary" size="md" onClick={onBack}>
          Back
        </Button>
        <h1 className="reading-view__title font-xl fw-600 m-0 flex-1">Read</h1>
      </div>
      <Box variant="card" padding="md">
        <p className="font-sm m-0">Loading…</p>
      </Box>
    </div>
  );
}

function ReadingErrorState({ onBack, onRetry }: { onBack: () => void; onRetry: () => void }) {
  return (
    <div className="w-full flex-col gap-md">
      <div className="flex-align-center gap-sm">
        <Button variant="secondary" size="md" onClick={onBack}>
          Back
        </Button>
        <h1 className="reading-view__title font-xl fw-600 m-0 flex-1">Read</h1>
      </div>
      <Alert tone="neutral" title="This text could not be loaded.">
        <Button variant="primary" size="md" className="w-full" onClick={onRetry}>
          Try again
        </Button>
      </Alert>
    </div>
  );
}

type ReadingBodyProps = ReadingViewProps & { passage: PassageDetail };

function ReadingBody({
  passage,
  onBack,
  showPinyin,
  onShowPinyinChange,
  showMeaning,
  onShowMeaningChange,
  activeSentence,
  isPlaying,
  isAudioLoading,
  audioUnavailable,
  onTogglePlay,
  onSlower,
  onWordOpen,
  onSentenceVisible,
  restoreToSentence,
  onFinish,
  isFinishing,
  finishFailed,
}: ReadingBodyProps) {
  const { text, lang } = useHanzi();
  const sentencesRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);
  const [sentencesId] = useState(() => `reader-sentences-${passage.id}`);

  // Scroll back to the saved sentence once per mount.
  useEffect(() => {
    if (restoredRef.current || restoreToSentence === null || restoreToSentence <= 0) return;
    restoredRef.current = true;
    const root = sentencesRef.current;
    const target = root?.querySelector(`[data-sentence-index="${restoreToSentence}"]`);
    target?.scrollIntoView({ block: "center" });
  }, [restoreToSentence]);

  // Reading position: the highest sentence at least half on screen. The viewport is the
  // root, because the page scrolls and the list is not a scroll box of its own.
  const onSentenceVisibleRef = useRef(onSentenceVisible);
  useEffect(() => {
    onSentenceVisibleRef.current = onSentenceVisible;
  }, [onSentenceVisible]);

  useEffect(() => {
    const root = sentencesRef.current;
    if (!root) return;
    const targets = root.querySelectorAll<HTMLElement>("[data-sentence-index]");
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)
          .map((entry) => Number((entry.target as HTMLElement).dataset.sentenceIndex))
          .filter((index) => Number.isFinite(index));
        if (visible.length > 0) {
          onSentenceVisibleRef.current(Math.max(...visible));
        }
      },
      { root: null, threshold: [0.5] },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [passage.id, passage.sentences.length]);

  return (
    <div className="reading-view--paper w-full flex-col gap-md p-lg radius-md">
      <div className="flex-align-center gap-sm shrink-0">
        <Button variant="secondary" size="md" onClick={onBack}>
          Back
        </Button>
        <h1
          lang={lang || undefined}
          className="reading-view__title overflow-hidden font-xl fw-600 m-0 flex-1"
        >
          {text(passage.title)}
        </h1>
      </div>

      <div className="flex-align-center shrink-0">
        <Switch label="Show pinyin" checked={showPinyin} onChange={onShowPinyinChange} />
      </div>

      <div id={sentencesId} className="flex-col gap-md" ref={sentencesRef}>
        {passage.sentences.length === 0 ? (
          <p className="font-sm m-0">This passage has no sentences yet.</p>
        ) : (
          passage.sentences.map((sentence) => (
            <SentenceDisplay
              key={sentence.index}
              sentence={sentence}
              isActive={activeSentence === sentence.index}
              showPinyin={showPinyin}
              showMeaning={showMeaning}
              onWordOpen={onWordOpen}
            />
          ))
        )}
      </div>

      <div className="flex-align-center flex-wrap gap-sm">
        <Button
          variant="secondary"
          size="md"
          aria-expanded={showMeaning}
          aria-controls={sentencesId}
          onClick={() => onShowMeaningChange(!showMeaning)}
        >
          Show meaning
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={onTogglePlay}
          disabled={isAudioLoading || passage.sentences.length === 0}
          loading={isAudioLoading}
        >
          {isPlaying ? "Pause" : "Play"}
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={onSlower}
          disabled={isAudioLoading || passage.sentences.length === 0}
        >
          Slower
        </Button>
      </div>

      <p className="font-sm text-secondary m-0">The sentence being played is highlighted.</p>

      {audioUnavailable && (
        <p role="status" className="font-xs text-secondary m-0">
          Audio is not available right now.
        </p>
      )}

      <div className="shrink-0">
        <Button
          variant="primary"
          size="md"
          className="w-full"
          onClick={onFinish}
          loading={isFinishing}
        >
          Finish reading
        </Button>
        {finishFailed && (
          <p role="alert" className="font-sm m-0 mt-xs">
            Could not save that you finished. Try again.
          </p>
        )}
      </div>
    </div>
  );
}
