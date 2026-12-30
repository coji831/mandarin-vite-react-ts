/**
 * @file ReadingView.tsx
 * @description The reader (Epic 54 / Story 54-3): one text, sentence by sentence, on the dark
 * ground of the wireframe. Presentational: the page owns data, audio and the word sheet and passes them in.
 *
 * Frames: `reader` (Back, Show pinyin, words, Show meaning, Play / Pause, Slower, Finish reading),
 * `reader-loading` (Back, "Loading…") and `reader-error` (Back, "This text could not be loaded."
 * with Try again). Only "Finish reading" marks a text finished; reaching the last sentence or the
 * end of audio does not.
 *
 * The scroll position is observed against the viewport and reported as the current sentence, so
 * reopening an unfinished text returns there (restored by the page through `restoreToSentence`).
 */
import { Alert, Box, Button, Switch } from "@coji831/spine-react";
import { useHanzi } from "shared/hooks";
import { useReadingPosition } from "../hooks/useReadingPosition";
import type { PassageLoadFailure } from "../hooks/usePassageDetail";
import { SentenceDisplay, type SentenceData } from "./SentenceDisplay";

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
  /** Why the load failed; picks the notice. Read only when `hasError` is true. */
  failure?: PassageLoadFailure | null;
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
  if (hasError) {
    return (
      <ReadingErrorState failure={props.failure} onBack={props.onBack} onRetry={props.onRetry} />
    );
  }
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
        <h1 className="font-2xl fw-600 m-0 flex-1">Read</h1>
      </div>
      <Box variant="card" padding="md">
        <p className="font-sm m-0">Loading…</p>
      </Box>
    </div>
  );
}

function ReadingErrorState({
  failure,
  onBack,
  onRetry,
}: {
  failure: PassageLoadFailure | null | undefined;
  onBack: () => void;
  onRetry: () => void;
}) {
  const notFound = failure === "not-found";
  return (
    <div className="w-full flex-col gap-md">
      <div className="flex-align-center gap-sm">
        <Button variant="secondary" size="md" onClick={onBack}>
          Back
        </Button>
        <h1 className="font-2xl fw-600 m-0 flex-1">Read</h1>
      </div>
      <Alert
        tone="neutral"
        title={notFound ? "This text is not available." : "This text could not be loaded."}
      >
        {failure === "offline" && (
          <p className="m-0">You are offline. Texts load when you are back online.</p>
        )}
        <Button
          variant="primary"
          size="md"
          className="w-full"
          onClick={notFound ? onBack : onRetry}
        >
          {notFound ? "Back to Read" : "Try again"}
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
  const { sentencesRef, sentencesId } = useReadingPosition({
    passageId: passage.id,
    sentenceCount: passage.sentences.length,
    restoreToSentence,
    onSentenceVisible,
  });

  return (
    <div className="w-full flex-col gap-md">
      <div className="flex-align-center gap-sm shrink-0">
        <Button variant="secondary" size="md" onClick={onBack}>
          Back
        </Button>
        <h1 lang={lang || undefined} className="overflow-hidden font-2xl fw-600 m-0 flex-1">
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

      <div className="flex-col gap-sm">
        <Button
          variant="secondary"
          size="md"
          aria-expanded={showMeaning}
          aria-controls={sentencesId}
          onClick={() => onShowMeaningChange(!showMeaning)}
        >
          Show meaning
        </Button>
        <div className="flex gap-sm">
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            onClick={onTogglePlay}
            disabled={isAudioLoading || passage.sentences.length === 0}
            loading={isAudioLoading}
          >
            {isPlaying ? "Pause" : "Play"}
          </Button>
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            onClick={onSlower}
            disabled={isAudioLoading || passage.sentences.length === 0}
          >
            Slower
          </Button>
        </div>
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
