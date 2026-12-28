/**
 * @file features/session/components/SessionRunView.tsx
 * @description The daily run on bare `/session` (Epic 51 / Stories 51-6 to 51-8): front, answer or miss, read, the write
 *   step when due, write result and sentence, in order, for each due item; then the new word (newWord, newAnswer and the
 *   same read, write and sentence) when there is one; then the summary. The hook loads the items and moves the steps;
 *   this component picks the frame and the body for the step. Story 51-9: a rating kept on this device shows the
 *   save-failure frame on the post-rating steps (`session-savefail`); a held rating shows the sign-in ended screen.
 */
import { Alert, Skeleton } from "@coji831/spine-react";
import { Button, PageShell, PageStack } from "shared/components";
import { RUN_COPY } from "../constants/runCopy";
import { useSessionRun } from "../hooks/useSessionRun";
import { RunFrame, type RunFrameProps } from "./RunFrame";
import { AnswerBody, FrontBody, MissBody, ReadBody } from "./RunSteps";
import { NewAnswerBody, NewWordBody } from "./NewWordSteps";
import { SentenceStep } from "./SentenceStep";
import { SessionSummary } from "./SessionSummary";
import { SignInEndedView } from "./PersistenceStates";
import { WriteBody, WriteResultBody } from "./WriteSteps";

export function SessionRunView() {
  const run = useSessionRun();

  // A held rating ends the sign-in and wins over the load state: the sign-out reloads the run as a guest, and that
  // reload can fail or be pending while the expired screen must show (51-9).
  if (run.sessionExpired) {
    return <SignInEndedView />;
  }
  if (run.loadStatus === "loading") {
    return <Skeleton variant="line" width="100%" height="120px" />;
  }
  if (run.loadStatus === "failed") {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          <p className="font-sm text-secondary m-0">{RUN_COPY.loadError}</p>
          <Button variant="secondary" onClick={run.reload}>
            {RUN_COPY.tryAgain}
          </Button>
        </PageStack>
      </PageShell>
    );
  }

  const { item, step } = run;
  // A rating kept on this device after the post-rating steps shows the save-failure frame until "Try again".
  const postRating = step === "readRated" || step === "miss";
  if (postRating && run.ratingStatus === "kept") {
    return (
      <RunFrame step={step} main={{ label: RUN_COPY.tryAgain, onClick: run.retryRating }}>
        <Alert tone="neutral" title={RUN_COPY.saveFailed} />
      </RunFrame>
    );
  }
  if (step === "summary") {
    return (
      <SessionSummary
        reviewed={run.summary.reviewed}
        storiesRead={run.summary.storiesRead}
        onOneMoreRound={run.reload}
      />
    );
  }

  const frame = frameFor(step, run, item !== null);
  return <RunFrame {...frame.props}>{frame.body}</RunFrame>;
}

type Run = ReturnType<typeof useSessionRun>;

function frameFor(
  step: Run["step"],
  run: Run,
  hasItem: boolean,
): { props: Omit<RunFrameProps, "children">; body: React.ReactNode } {
  const item = run.item;
  switch (step) {
    case "front":
      return {
        props: {
          step,
          onSkip: run.skipToRead,
          main: { label: RUN_COPY.showAnswer, onClick: run.showAnswer, disabled: !hasItem },
        },
        body: <FrontBody hasItem={hasItem} />,
      };
    case "newWord":
      return {
        props: {
          step,
          onSkip: run.skipToRead,
          main: { label: RUN_COPY.showAnswer, onClick: run.showAnswer, disabled: !hasItem },
        },
        body: item ? <NewWordBody item={item} /> : null,
      };
    case "newAnswer":
      return {
        props: { step },
        body: item ? <NewAnswerBody item={item} onRate={run.rate} /> : null,
      };
    case "answer":
      return {
        props: { step },
        body: item ? <AnswerBody item={item} onRate={run.rate} /> : null,
      };
    case "miss":
      return {
        props: {
          step,
          main: { label: RUN_COPY.continue, onClick: run.continueFromMiss },
        },
        body: item ? <MissBody item={item} saved={run.ratingStatus !== "idle"} /> : null,
      };
    case "read":
    case "readRated":
      return {
        props: {
          step,
          onSkip: run.readDone,
          main: { label: RUN_COPY.understood, onClick: run.readDone },
        },
        body: (
          <ReadBody passage={run.passage} rated={step === "readRated" ? run.ratingStatus : null} />
        ),
      };
    case "write":
      return {
        props: {
          step,
          onSkip: run.skipWrite,
          main: {
            label: RUN_COPY.check,
            onClick: run.checkWrite,
            disabled: run.write.needed === null,
          },
        },
        body: item ? <WriteBody item={item} write={run.write} /> : null,
      };
    case "writeResult":
      return {
        props: {
          step,
          main: { label: RUN_COPY.continue, onClick: run.writeContinue },
        },
        body: (
          <WriteResultBody
            character={item?.character ?? ""}
            result={run.write.result}
            status={run.write.status}
            onTryAgain={run.tryAgainWrite}
          />
        ),
      };
    case "sentence":
      return {
        props: {
          step,
          onSkip: run.finish,
          main: { label: RUN_COPY.finish, onClick: run.finish },
        },
        body: <SentenceStep />,
      };
    case "summary":
      return { props: { step }, body: null };
  }
}
