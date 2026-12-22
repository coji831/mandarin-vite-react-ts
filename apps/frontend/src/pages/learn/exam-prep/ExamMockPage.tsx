/**
 * @file pages/learn/exam-prep/ExamMockPage.tsx
 * @description Route container for `/learn/exam-prep/mock` (Epic 46 Story 46-7; `detail` archetype, Focus). The
 * countdown sits in the PageHeader slot (the recessed top bar's task). A finished submit moves to the results page;
 * without a mock in the session the page shows an empty state that leads back to the picker.
 */
import { Button, Empty } from "@coji831/spine-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ExamMockView, EXAM_PART_LABEL, useExamMock } from "features/exam-prep";
import { useAudioItemPlayback } from "shared/hooks";
import { CountdownTimer, PageHeader, PageShell, PageStack } from "shared/components";
import { learn_exam_prep, learn_exam_prep_results } from "shared/constants";

export function ExamMockPage() {
  const navigate = useNavigate();
  const exam = useExamMock();
  const { play } = useAudioItemPlayback();

  useEffect(() => {
    if (exam.submitStatus === "done") navigate(learn_exam_prep_results, { replace: true });
  }, [exam.submitStatus, navigate]);

  return (
    <PageShell archetype="detail">
      <PageStack>
        {exam.mock && exam.item ? (
          <>
            <PageHeader
              title={`${EXAM_PART_LABEL[exam.mock.part]} mock`}
              description={`HSK ${exam.mock.level}, ${exam.total} questions.`}
            >
              <CountdownTimer seconds={exam.secondsLeft} />
            </PageHeader>
            <ExamMockView
              item={exam.item}
              index={exam.index}
              total={exam.total}
              answeredCount={exam.answeredCount}
              selectedOptionId={exam.selectedOptionId}
              timeUp={exam.timeUp}
              online={exam.online}
              isLast={exam.isLast}
              submitStatus={exam.submitStatus}
              submitDisabled={exam.submitDisabled}
              onSelect={exam.select}
              onNext={exam.next}
              onBack={exam.back}
              onSubmit={exam.submit}
              onPlayAudio={(text) => play(text, { textIsChinese: true })}
            />
          </>
        ) : (
          <>
            <PageHeader title="Mock exam" />
            <Empty
              title="No mock in progress"
              description="Pick a part to start a timed mock."
              action={
                <Button variant="secondary" onClick={() => navigate(learn_exam_prep)}>
                  Choose a part
                </Button>
              }
            />
          </>
        )}
      </PageStack>
    </PageShell>
  );
}
