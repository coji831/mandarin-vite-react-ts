/**
 * @file features/session/components/SessionRunView.tsx
 * @description The daily run on `/session` (Epic 51 / Stories 51-6 to 51-9). The hook loads the words and moves the
 *   steps; this component picks the frame and the body for the step. A rating that could not be sent shows the
 *   save-failure frame (`session-savefail`); a held rating shows the sign-in ended screen. `?size=small` is Today's
 *   "Start small".
 */
import { Alert, Skeleton } from "@coji831/spine-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, PageShell, PageStack } from "shared/components";
import { dashboard_page, hsk_page } from "shared/constants";
import { RUN_COPY } from "../constants/runCopy";
import { useHasSavedRun } from "../hooks/useHasSavedRun";
import { useSessionRun } from "../hooks/useSessionRun";
import { useAuth } from "../../auth";
import { RunFrame, type RunFrameProps } from "./RunFrame";
import {
  AnswerBody,
  FrontBody,
  MissBody,
  PlayPassage,
  RatingActions,
  ReadBody,
  RunWord,
  pinyinLine,
} from "./RunSteps";
import { NewAnswerBody, NewWordBody } from "./NewWordSteps";
import { SentenceStep } from "./SentenceStep";
import { SessionSummary } from "./SessionSummary";
import { SignInEndedView } from "./PersistenceStates";
import { WriteBody, WriteResultBody } from "./WriteSteps";

export function SessionRunView() {
  const [params] = useSearchParams();
  const run = useSessionRun(params.get("size") === "small");
  const { isAuthenticated } = useAuth();
  const hasSavedRun = useHasSavedRun(isAuthenticated);
  const navigate = useNavigate();
  const close = (
    <Button variant="secondary" onClick={() => navigate(dashboard_page)}>
      {RUN_COPY.close}
    </Button>
  );

  // A held rating ends the sign-in and wins over the load state: the sign-out reloads the run as a guest, and that
  // reload can fail or be pending while the expired screen must show (51-9).
  if (run.sessionExpired) {
    return <SignInEndedView shape={run.shape} />;
  }
  if (run.loadStatus !== "ready") {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          <div>{close}</div>
          {run.loadStatus === "loading" ? (
            <Skeleton variant="line" width="100%" height="120px" />
          ) : (
            <>
              <p className="font-sm text-secondary m-0">{RUN_COPY.loadError}</p>
              <Button variant="secondary" onClick={run.reload}>
                {RUN_COPY.tryAgain}
              </Button>
            </>
          )}
        </PageStack>
      </PageShell>
    );
  }

  const { step } = run;
  if (step === "summary") {
    return (
      <SessionSummary {...run.summary} signedIn={isAuthenticated} onOneMoreRound={run.reload} />
    );
  }
  // A rating kept on this device shows the save-failure frame, with the word it was for, until "Try again" sends it.
  if (run.ratingStatus === "kept" && run.ratedItem) {
    return (
      <RunFrame
        shape={run.shape}
        step="answer"
        main={{ label: RUN_COPY.tryAgain, onClick: run.retryRating }}
      >
        <RunWord item={run.ratedItem} />
        <p className="font-lg fw-600 text-primary m-0">{pinyinLine(run.ratedItem)}</p>
        <Alert tone="neutral" title={RUN_COPY.saveFailed} />
      </RunFrame>
    );
  }

  const frame = frameFor(run, hasSavedRun);
  return (
    <RunFrame shape={run.shape} {...frame.props}>
      {frame.body}
    </RunFrame>
  );
}

type Run = ReturnType<typeof useSessionRun>;

function frameFor(
  run: Run,
  hasSavedRun: boolean,
): {
  props: Omit<RunFrameProps, "children">;
  body: React.ReactNode;
} {
  const { item, step } = run;
  const review = {
    onSkip: run.skipWord,
    main: { label: RUN_COPY.showAnswer, onClick: run.showAnswer, disabled: item === null },
  };
  const rating = { step, actions: <RatingActions onRate={run.rate} /> };
  switch (step) {
    case "front":
      return { props: { step, ...review }, body: <FrontBody item={item} /> };
    case "newWord":
      // Close goes to the HSK resume state when a run is saved (55-16), otherwise to Today.
      return {
        props: { step, ...review, closeTo: hasSavedRun ? hsk_page : dashboard_page },
        body: item ? <NewWordBody item={item} left={run.newWordsLeft} /> : null,
      };
    case "newAnswer":
      return { props: rating, body: item ? <NewAnswerBody item={item} /> : null };
    case "answer":
      return { props: rating, body: item ? <AnswerBody item={item} /> : null };
    case "miss":
      return {
        props: { step, main: { label: RUN_COPY.continue, onClick: run.continueFromMiss } },
        body: item ? <MissBody item={item} saved={run.ratingStatus !== "sending"} /> : null,
      };
    case "read":
    case "readRated":
      return {
        props: {
          step,
          onSkip: run.skipRead,
          main: { label: RUN_COPY.understood, onClick: run.readDone },
          actions: run.passage?.sentence ? <PlayPassage text={run.passage.sentence.text} /> : null,
        },
        body: (
          <ReadBody
            passage={run.passage}
            failed={run.passageFailed}
            rated={step === "readRated" ? run.ratingStatus : null}
          />
        ),
      };
    case "write":
      return {
        props: {
          step,
          bodyPushes: true,
          onSkip: run.nextWrite,
          main: {
            label: RUN_COPY.check,
            onClick: run.checkWrite,
            disabled: run.write.needed === null,
          },
        },
        body: item ? <WriteBody key={item.itemId} item={item} write={run.write} /> : null,
      };
    case "writeResult":
      return {
        props: {
          step,
          bodyPushes: true,
          main: { label: RUN_COPY.continue, onClick: run.nextWrite },
        },
        body: (
          <WriteResultBody
            character={item?.character ?? ""}
            line={item ? pinyinLine(item) : ""}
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
          bodyPushes: true,
          onSkip: run.finish,
          main: { label: RUN_COPY.finish, onClick: run.finish },
        },
        body: <SentenceStep word={item?.character ?? ""} />,
      };
    case "summary":
      return { props: { step }, body: null };
  }
}
