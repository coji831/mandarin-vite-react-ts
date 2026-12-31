/**
 * @file pages/learn/exam-prep/ExamMockQuestionPage.tsx
 * @description Route container for `/test/mock/question` (Epic 55 Story 55-12; `detail` archetype, Focus). One
 * question at a time of the 40-item mock on one clock. "See results" on the last step submits and goes to the results
 * route. "Close" opens the leave confirm; "Leave" discards the answers and returns to HSK. Without a mock in the session
 * the page shows an empty state that leads back to the intro.
 */
import { Button, Empty } from "@coji831/spine-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExamMockView, useExamMock } from "features/exam-prep";
import { useAudioItemPlayback } from "shared/hooks";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page, test_mock, test_results } from "shared/constants";

export function ExamMockQuestionPage() {
  const navigate = useNavigate();
  const exam = useExamMock();
  const { play, error: audioError } = useAudioItemPlayback();
  const [leaveOpen, setLeaveOpen] = useState(false);
  // The item whose audio play was last requested; a failed play falls back to that item's text.
  const playedItemId = useRef<string | null>(null);

  useEffect(() => {
    if (exam.submitStatus === "done") navigate(test_results, { replace: true });
  }, [exam.submitStatus, navigate]);

  const itemId = exam.item?.itemId ?? null;
  const switchToText = exam.switchToText;
  useEffect(() => {
    if (audioError && itemId !== null && playedItemId.current === itemId) switchToText();
  }, [audioError, itemId, switchToText]);

  const leave = () => {
    exam.abandon();
    navigate(hsk_page);
  };

  if (!exam.mock || !exam.item) {
    return (
      <PageShell archetype="detail">
        <PageStack>
          <PageHeader title="HSK 1 mock" />
          <Empty
            title="No mock in progress"
            description="Start a mock to take the timed questions."
            action={
              <Button variant="secondary" onClick={() => navigate(test_mock)}>
                Back to the mock intro
              </Button>
            }
          />
        </PageStack>
      </PageShell>
    );
  }

  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader title={`HSK ${exam.mock.level} mock`} />
        <ExamMockView
          item={exam.item}
          index={exam.index}
          total={exam.total}
          secondsLeft={exam.secondsLeft}
          selectedOptionId={exam.selectedOptionId}
          timeUp={exam.timeUp}
          textOnly={exam.textOnly}
          online={exam.online}
          isLast={exam.isLast}
          submitStatus={exam.submitStatus}
          submitDisabled={exam.submitDisabled}
          leaveOpen={leaveOpen}
          onSelect={exam.select}
          onNext={exam.next}
          onSubmit={exam.submit}
          onPlayAudio={(text) => {
            playedItemId.current = itemId;
            play(text, { textIsChinese: true });
          }}
          onSwitchToText={exam.switchToText}
          onOpenLeave={() => setLeaveOpen(true)}
          onKeepGoing={() => setLeaveOpen(false)}
          onLeave={leave}
        />
      </PageStack>
    </PageShell>
  );
}
