/**
 * @file features/first-visit/components/ListeningPracticeView.tsx
 * @description Presentational listening practice at `/start/tone` (Epic 52 / Story 52-3). Frames: intro, tones, pair
 *   (with Check, then the right or wrong line), and the load error. No state of its own: the container owns the hook.
 */
import { useId } from "react";
import { Alert, Box, RadioGroup } from "@coji831/spine-react";
import { Button, PageHeader, PageShell, PageStack } from "shared/components";
import {
  LISTENING_AUDIO_UNAVAILABLE,
  LISTENING_BACK_LABEL,
  LISTENING_CHECK_LABEL,
  LISTENING_CHOICE_GROUP_LABEL,
  LISTENING_FINISH_LABEL,
  LISTENING_INTRO_CARDS,
  LISTENING_INTRO_SUBTITLE,
  LISTENING_INTRO_TEXT,
  LISTENING_LATER_LABEL,
  LISTENING_LOAD_FAILED,
  LISTENING_NEXT_LABEL,
  LISTENING_PAIR_TEXT,
  LISTENING_PLAY_LABEL,
  LISTENING_TITLE,
  LISTENING_TONES_LINE,
  LISTENING_TONES_SUBTITLE,
  LISTENING_TONES_TEXT,
  LISTENING_CONTINUE_LABEL,
  LISTENING_TRY_AGAIN_LABEL,
  listeningAnswerLine,
  listeningProgressLabel,
} from "../constants";
import type { UseListeningPracticeResult } from "../hooks/useListeningPractice";
import type { ListeningChoiceKey } from "../utils/listeningChoices";
import "./FirstVisit.css";

export type ListeningPracticeViewProps = UseListeningPracticeResult;

function isChoiceKey(value: string): value is ListeningChoiceKey {
  return value === "correct" || value === "swapped";
}

export function ListeningPracticeView(props: ListeningPracticeViewProps) {
  const choiceGroupId = useId();
  const {
    frame,
    loading,
    leaving,
    pairNumber,
    total,
    pairCharacters,
    choices,
    selected,
    checked,
    answerRight,
    correctReading,
    isLastPair,
    audioUnavailable,
  } = props;
  const busy = leaving || loading;

  if (frame === "pair") {
    return (
      <PageShell archetype="wizard" className="first-visit flex-col">
        <PageStack size="default">
          <PageHeader
            title={listeningProgressLabel(pairNumber, total)}
            description={LISTENING_PAIR_TEXT}
          />

          <Button variant="secondary" disabled={leaving} onClick={props.playPair}>
            {LISTENING_PLAY_LABEL}
          </Button>

          {audioUnavailable && <Alert tone="neutral" title={LISTENING_AUDIO_UNAVAILABLE} />}

          {/* The question names the choice group for assistive tech; the readings are the visible labels. */}
          <span id={choiceGroupId} className="sr-only">
            {LISTENING_CHOICE_GROUP_LABEL}
          </span>
          <RadioGroup
            name="listening-choice"
            aria-labelledby={choiceGroupId}
            layout="horizontal"
            className="choice-pair"
            disabled={checked || leaving}
            options={choices.map((choice) => ({ value: choice.key, label: choice.label }))}
            value={selected}
            onChange={(value) => {
              if (isChoiceKey(value)) props.choose(value);
            }}
          />

          {checked && answerRight !== null && (
            <>
              <p role="status" className="font-lg text-primary m-0">
                {listeningAnswerLine(answerRight, correctReading)}
              </p>
              <p
                className="first-visit__hanzi font-4xl text-center text-primary m-0"
                lang="zh-Hans"
              >
                {pairCharacters.join(" ")}
              </p>
            </>
          )}

          <div className="first-visit__push" />
          {checked && isLastPair ? null : (
            <Button variant="secondary" disabled={leaving} onClick={() => void props.doLater()}>
              {LISTENING_LATER_LABEL}
            </Button>
          )}
          {checked ? (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={leaving}
              onClick={props.advance}
            >
              {isLastPair ? LISTENING_FINISH_LABEL : LISTENING_NEXT_LABEL}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={selected === null || leaving}
              onClick={props.check}
            >
              {LISTENING_CHECK_LABEL}
            </Button>
          )}
        </PageStack>
      </PageShell>
    );
  }

  if (frame === "error") {
    return (
      <PageShell archetype="wizard" className="first-visit flex-col">
        <PageStack size="default">
          <PageHeader title={LISTENING_TITLE} />
          <Alert tone="neutral" title={LISTENING_LOAD_FAILED} />
          <div className="first-visit__push" />
          <Button variant="secondary" disabled={busy} onClick={() => void props.doLater()}>
            {LISTENING_LATER_LABEL}
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={busy}
            loading={loading}
            onClick={() => void props.startDrills()}
          >
            {LISTENING_TRY_AGAIN_LABEL}
          </Button>
        </PageStack>
      </PageShell>
    );
  }

  if (frame === "tones") {
    return (
      <PageShell archetype="wizard" className="first-visit flex-col">
        <PageStack size="default">
          <PageHeader title={LISTENING_TITLE} description={LISTENING_TONES_SUBTITLE} />
          <p className="text-muted">{LISTENING_TONES_TEXT}</p>
          <Box variant="card" className="flex flex-col gap-sm">
            <p>{LISTENING_TONES_LINE}</p>
          </Box>
          {audioUnavailable && <Alert tone="neutral" title={LISTENING_AUDIO_UNAVAILABLE} />}
          <div className="first-visit__push" />
          <Button variant="secondary" disabled={busy} onClick={props.playTones}>
            {LISTENING_PLAY_LABEL}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={props.goToIntro}>
            {LISTENING_BACK_LABEL}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void props.doLater()}>
            {LISTENING_LATER_LABEL}
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={busy}
            loading={loading}
            onClick={() => void props.startDrills()}
          >
            {LISTENING_CONTINUE_LABEL}
          </Button>
        </PageStack>
      </PageShell>
    );
  }

  return (
    <PageShell archetype="wizard" className="first-visit flex-col">
      <PageStack size="default">
        <PageHeader title={LISTENING_TITLE} description={LISTENING_INTRO_SUBTITLE} />
        <p className="text-muted">{LISTENING_INTRO_TEXT}</p>
        {LISTENING_INTRO_CARDS.map((line) => (
          <Box key={line} variant="card" className="flex flex-col gap-sm">
            <p>{line}</p>
          </Box>
        ))}
        <div className="first-visit__push" />
        <Button variant="secondary" disabled={leaving} onClick={() => void props.doLater()}>
          {LISTENING_LATER_LABEL}
        </Button>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={leaving}
          onClick={props.goToTones}
        >
          {LISTENING_CONTINUE_LABEL}
        </Button>
      </PageStack>
    </PageShell>
  );
}
