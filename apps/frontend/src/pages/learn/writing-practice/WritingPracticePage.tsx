/**
 * @file pages/learn/writing-practice/WritingPracticePage.tsx
 * @description Route container for `/write` (Epic 36 Story 36-3; Epic 55 Story 55-11). Renders the `write` frame and the
 * `write-result` frame of the HSK tab. Composes PageShell -> PageHeader -> PageStack; the state lives in
 * `useWritePractice` and the frames in `features/writing-practice`.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page } from "shared/constants";
import {
  useWritePractice,
  WRITE_DESCRIPTION,
  WRITE_TITLE,
  WritePracticeView,
  WriteResultView,
} from "features/writing-practice";

export function WritingPracticePage() {
  const navigate = useNavigate();
  const practice = useWritePractice(1);
  const onBack = () => navigate(hsk_page);

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <PageHeader title={WRITE_TITLE} description={WRITE_DESCRIPTION} />
        {practice.view === "result" && practice.outcome ? (
          <WriteResultView
            character={practice.selected}
            outcome={practice.outcome}
            onDone={onBack}
            onNext={practice.next}
          />
        ) : (
          <WritePracticeView
            level={practice.level}
            onLevelChange={practice.setLevel}
            candidates={practice.candidates}
            selected={practice.selected}
            onSelect={practice.select}
            strokes={practice.strokes}
            strokeData={practice.strokeData}
            showStrokes={practice.showStrokes}
            status={practice.status}
            errorMessage={practice.errorMessage}
            onBeginStroke={practice.beginStroke}
            onExtendStroke={practice.extendStroke}
            onEndStroke={practice.endStroke}
            onClear={practice.clearStrokes}
            onToggleStrokes={practice.toggleStrokes}
            onStrokeCount={practice.reportStrokeCount}
            onStrokeDataMissing={practice.reportStrokeDataMissing}
            onCheck={practice.check}
            onGrade={practice.grade}
            onBack={onBack}
          />
        )}
      </PageStack>
    </PageShell>
  );
}
