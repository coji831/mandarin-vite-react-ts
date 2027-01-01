/**
 * @file features/session/components/SentenceStep.tsx
 * @description The sentence step of the daily run (Epic 51 / Story 51-6): the word to use, a "Your sentence" text input,
 *   Record and Play mine through `usePitchCapture`. Recording is not scored. Finish and Skip this are on the run frame.
 */
import { Input } from "@coji831/spine-react";
import { Button } from "shared/components";
import { RUN_COPY } from "../constants/runCopy";
import { useSentenceStep } from "../hooks/useSentenceStep";

export function SentenceStep({ word }: { word: string }) {
  const { sentence, setSentence, take, capture } = useSentenceStep();

  return (
    <>
      {word ? <p className="font-md text-primary m-0">{RUN_COPY.sayWith(word)}</p> : null}
      <label htmlFor="run-sentence" className="font-sm text-secondary">
        {RUN_COPY.yourSentence}
      </label>
      <Input
        id="run-sentence"
        className="w-full"
        value={sentence}
        onChange={(event) => setSentence(event.target.value)}
      />
      <div className="run-frame__push" />
      <div className="flex gap-sm">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => (capture.isRecording ? capture.stop() : void capture.start())}
        >
          {capture.isRecording ? RUN_COPY.stopRecording : RUN_COPY.record}
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          disabled={take === null || capture.isPlaying}
          onClick={() => take && capture.play(take.audio)}
        >
          {RUN_COPY.playMine}
        </Button>
      </div>
      {capture.error ? <p className="font-sm text-secondary m-0">{capture.error.message}</p> : null}
    </>
  );
}
