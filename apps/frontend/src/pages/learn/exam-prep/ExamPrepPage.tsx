/**
 * @file pages/learn/exam-prep/ExamPrepPage.tsx
 * @description Route container for `/hsk` (Epic 46 Story 46-7; `list` archetype, Browse). Composes
 * PageShell (list measure) -> PageHeader (the one primary "Start mock") -> PageStack -> the part picker. State lives
 * in `useExamPicker`; starting a mock navigates to the timed mock.
 */
import { Button } from "@coji831/spine-react";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAudioFirstTrack } from "features/audio-first";
import { ExamPartPicker, useExamPicker } from "features/exam-prep";
import { PageHeader, PageLinks, PageShell, PageStack } from "shared/components";
import { hsk_bridge, test_mock, test_quiz, write_page } from "shared/constants";

const PRACTICE_LINKS = [
  { label: "Writing practice", to: write_page },
  { label: "Quiz", to: test_quiz },
];

/** Only a Fast Casual learner has a path to switch. */
const BRIDGE_LINK = { label: "Switch your study path", to: hsk_bridge };

export function ExamPrepPage() {
  const navigate = useNavigate();
  const onStarted = useCallback(() => navigate(test_mock), [navigate]);
  const picker = useExamPicker(onStarted);
  const busy = picker.status === "loading";
  const defaultPart = picker.lastPart ?? picker.parts[0];
  const { isFastCasual } = useAudioFirstTrack();
  const links = isFastCasual ? [...PRACTICE_LINKS, BRIDGE_LINK] : PRACTICE_LINKS;

  return (
    <PageShell archetype="list" aria-busy={busy}>
      <PageStack>
        <PageHeader
          title="Exam prep"
          description="Pick a part, take a timed mock and see your score and prediction."
        >
          <Button
            variant="primary"
            loading={busy}
            disabled={busy || picker.status === "offline" || !defaultPart}
            onClick={() => defaultPart && picker.start(defaultPart)}
          >
            Start mock
          </Button>
        </PageHeader>
        <PageLinks label="More HSK practice" links={links} />
        <ExamPartPicker
          status={picker.status}
          parts={picker.parts}
          level={picker.level}
          onOpen={picker.start}
          onRetry={() => defaultPart && picker.start(defaultPart)}
        />
      </PageStack>
    </PageShell>
  );
}
