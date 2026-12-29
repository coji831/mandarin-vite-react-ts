/**
 * @file features/first-visit/components/GuestSampleView.tsx
 * @description Presentational guest sample (Epic 52 / Story 52-5): the card, the answer, the sentence and the summary.
 *   The card and answer are "Step 1 of 2", the sentence "Step 2 of 2". Close is at the top left. No state of its own;
 *   the container owns the hook.
 */
import { Box, Progress } from "@coji831/spine-react";
import { Button, PageShell, PageStack } from "shared/components";
import type { Rating } from "../../review/types";
import { GUEST_SAMPLE, GUEST_SAMPLE_COPY } from "../constants";
import type { GuestSampleStep } from "../hooks/useGuestSample";
import "./FirstVisit.css";

export interface GuestSampleViewProps {
  step: GuestSampleStep;
  meaningShown: boolean;
  onClose: () => void;
  onShowAnswer: () => void;
  onRate: (rating: Rating) => void;
  onSkip: () => void;
  onToggleMeaning: () => void;
  onFinish: () => void;
  onBackToToday: () => void;
  onCreateAccount: () => void;
}

const PINYIN_LINE = `${GUEST_SAMPLE.pinyin} · ${GUEST_SAMPLE.meaning}`;

export function GuestSampleView({
  step,
  meaningShown,
  onClose,
  onShowAnswer,
  onRate,
  onSkip,
  onToggleMeaning,
  onFinish,
  onBackToToday,
  onCreateAccount,
}: GuestSampleViewProps) {
  if (step === "summary") {
    return (
      <PageShell archetype="detail" className="first-visit flex-col">
        <PageStack size="default">
          <h1 className="font-2xl fw-600 tracking-tight text-primary m-0">
            {GUEST_SAMPLE_COPY.doneHeading}
          </h1>
          <Box as="section" variant="card" padding="md">
            <p className="font-md text-primary m-0">{GUEST_SAMPLE_COPY.doneCount}</p>
          </Box>
          <div className="first-visit__push" />
          <Button variant="secondary" onClick={onBackToToday}>
            {GUEST_SAMPLE_COPY.backToToday}
          </Button>
          <Button variant="primary" size="lg" className="w-full" onClick={onCreateAccount}>
            {GUEST_SAMPLE_COPY.keepAccount}
          </Button>
        </PageStack>
      </PageShell>
    );
  }

  const stepNumber = step === "read" ? 2 : 1;

  return (
    <PageShell archetype="detail" className="first-visit flex-col">
      <PageStack size="default">
        <div className="flex justify-between gap-sm">
          <Button variant="secondary" onClick={onClose}>
            {GUEST_SAMPLE_COPY.close}
          </Button>
          <p className="font-sm text-secondary m-0">{GUEST_SAMPLE_COPY.stepOf(stepNumber)}</p>
        </div>
        <Progress
          value={stepNumber === 1 ? 50 : 100}
          aria-label={GUEST_SAMPLE_COPY.progressLabel}
        />

        {step === "front" ? (
          <>
            <h1 className="sr-only">Review</h1>
            <p
              className="first-visit__hanzi font-4xl fw-600 text-center text-primary m-0"
              lang="zh-Hans"
            >
              {GUEST_SAMPLE.word}
            </p>
            <p className="font-md text-secondary m-0">{GUEST_SAMPLE_COPY.prompt}</p>
            <div className="first-visit__push" />
            <Button variant="secondary" onClick={onSkip}>
              {GUEST_SAMPLE_COPY.skip}
            </Button>
            <Button variant="primary" size="lg" className="w-full" onClick={onShowAnswer}>
              {GUEST_SAMPLE_COPY.showAnswer}
            </Button>
          </>
        ) : null}

        {step === "answer" ? (
          <>
            <h1 className="sr-only">Review</h1>
            <p
              className="first-visit__hanzi font-4xl fw-600 text-center text-primary m-0"
              lang="zh-Hans"
            >
              {GUEST_SAMPLE.word}
            </p>
            <p className="font-lg fw-600 text-primary m-0">{PINYIN_LINE}</p>
            <div className="first-visit__push" />
            <div className="flex gap-sm">
              <Button variant="secondary" className="flex-1" onClick={() => onRate("again")}>
                {GUEST_SAMPLE_COPY.again}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => onRate("good")}>
                {GUEST_SAMPLE_COPY.good}
              </Button>
            </div>
          </>
        ) : null}

        {step === "read" ? (
          <>
            <h1 className="font-2xl fw-600 tracking-tight text-primary m-0">
              {GUEST_SAMPLE_COPY.readHeading}
            </h1>
            <p className="first-visit__hanzi font-4xl text-center text-primary m-0" lang="zh-Hans">
              {GUEST_SAMPLE.sentence}
            </p>
            <Button variant="secondary" aria-expanded={meaningShown} onClick={onToggleMeaning}>
              {GUEST_SAMPLE_COPY.showMeaning}
            </Button>
            {meaningShown ? (
              <p className="font-md text-secondary m-0">{GUEST_SAMPLE.sentenceMeaning}</p>
            ) : null}
            <div className="first-visit__push" />
            <Button variant="primary" size="lg" className="w-full" onClick={onFinish}>
              {GUEST_SAMPLE_COPY.finish}
            </Button>
          </>
        ) : null}
      </PageStack>
    </PageShell>
  );
}
