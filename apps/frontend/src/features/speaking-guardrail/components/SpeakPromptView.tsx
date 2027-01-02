/**
 * @file components/SpeakPromptView.tsx
 * @description The body of the prompt screen (Epic 56 Stories 56-5, 56-6). Frame `speak-prompt`: the sentence, Model,
 *   Record (reads "Stop" while recording), Mine, and "Can't speak now" above Done at the bottom. Frame `speak-nomic`
 *   (microphone blocked): the message, then Model and Done. The title row belongs to the page. Props only.
 */
import { Alert } from "@coji831/spine-react";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { Button, ButtonRow, CentredWords } from "shared/components";
import {
  AUDIO_FAILED,
  COMPARE_NOTE,
  DONE_LABEL,
  LATER_LABEL,
  MIC_BLOCKED,
  MINE_LABEL,
  MODEL_LABEL,
  RECORD_LABEL,
  STOP_LABEL,
} from "../constants";
import "./SpeakPromptView.css";

export interface SpeakPromptViewProps {
  prompt: Pick<SpeakingPhrasePrompt, "hanzi" | "pinyin" | "english">;
  audioFailed: boolean;
  micBlocked: boolean;
  isRecording: boolean;
  /** A recording exists, so Mine can play it. */
  hasTake: boolean;
  onModel: () => void;
  onRecord: () => void;
  onMine: () => void;
  onLater: () => void;
  onDone: () => void;
}

export function SpeakPromptView({
  prompt,
  audioFailed,
  micBlocked,
  isRecording,
  hasTake,
  onModel,
  onRecord,
  onMine,
  onLater,
  onDone,
}: SpeakPromptViewProps) {
  const model = (
    <Button variant="secondary" onClick={onModel}>
      {MODEL_LABEL}
    </Button>
  );
  const audioAlert = audioFailed ? <Alert tone="neutral" title={AUDIO_FAILED} /> : null;
  const done = (
    <Button variant="primary" className="w-full" onClick={onDone}>
      {DONE_LABEL}
    </Button>
  );

  if (micBlocked) {
    return (
      <>
        <Alert tone="neutral" title={MIC_BLOCKED} />
        {audioAlert}
        <div className="speak-prompt__push" />
        {model}
        {done}
      </>
    );
  }

  return (
    <>
      <CentredWords lang="zh-Hans" className="font-4xl fw-600">
        {prompt.hanzi}
      </CentredWords>
      <p className="font-lg text-primary m-0" lang="zh-Latn">
        {prompt.pinyin}
      </p>
      <p className="font-md text-primary m-0">{prompt.english}</p>
      <ButtonRow>
        {model}
        <Button variant="secondary" onClick={onRecord}>
          {isRecording ? STOP_LABEL : RECORD_LABEL}
        </Button>
        <Button variant="secondary" onClick={onMine} disabled={!hasTake}>
          {MINE_LABEL}
        </Button>
      </ButtonRow>
      {audioAlert}
      <p className="font-md text-primary m-0">{COMPARE_NOTE}</p>

      <div className="speak-prompt__push" />
      <Button variant="secondary" onClick={onLater}>
        {LATER_LABEL}
      </Button>
      {done}
    </>
  );
}
