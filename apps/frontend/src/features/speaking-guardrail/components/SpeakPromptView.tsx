/**
 * @file components/SpeakPromptView.tsx
 * @description The body of the prompt screen (Epic 56 Story 56-5, frame `speak-prompt`): the sentence, Model, and
 *   "Can't speak now" above Done at the bottom. The title row belongs to the page. Props only.
 */
import { Alert } from "@coji831/spine-react";
import type { SpeakingPhrasePrompt } from "@mandarin/shared-constants";
import { Button, ButtonRow, CentredWords } from "shared/components";
import { AUDIO_FAILED, COMPARE_NOTE, DONE_LABEL, LATER_LABEL, MODEL_LABEL } from "../constants";
import "./SpeakPromptView.css";

export interface SpeakPromptViewProps {
  prompt: Pick<SpeakingPhrasePrompt, "hanzi" | "pinyin" | "english">;
  audioFailed: boolean;
  onModel: () => void;
  onLater: () => void;
  onDone: () => void;
}

export function SpeakPromptView({
  prompt,
  audioFailed,
  onModel,
  onLater,
  onDone,
}: SpeakPromptViewProps) {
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
        <Button variant="secondary" onClick={onModel}>
          {MODEL_LABEL}
        </Button>
      </ButtonRow>
      {audioFailed ? <Alert tone="neutral" title={AUDIO_FAILED} /> : null}
      <p className="font-md text-primary m-0">{COMPARE_NOTE}</p>

      <div className="speak-prompt__push" />
      <Button variant="secondary" onClick={onLater}>
        {LATER_LABEL}
      </Button>
      <Button variant="primary" className="w-full" onClick={onDone}>
        {DONE_LABEL}
      </Button>
    </>
  );
}
