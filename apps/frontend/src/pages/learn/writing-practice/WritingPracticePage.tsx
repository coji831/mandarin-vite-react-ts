/**
 * @file pages/learn/writing-practice/WritingPracticePage.tsx
 * @description Route container for `/write` (Epic 36 Story 36-3; Epic 55 Story 55-11). Renders the `write` frame and the
 * `write-result` frame of the HSK tab, for the level of the learner's HSK goal. The state lives in the
 * `features/writing-practice` hooks.
 */
import { useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack, TitleWithBack } from "shared/components";
import { hsk_page } from "shared/constants";
import { useHideMenu } from "shared/hooks";
import { useAuth } from "features/auth";
import { useHskGoal } from "features/hsk";
import {
  useCharacterFacts,
  useStrokeQuiz,
  useWritePractice,
  WRITE_TITLE,
  WritePracticeView,
  WriteResultView,
  type WriteLevel,
} from "features/writing-practice";

function WritingScreen({ level, signedIn }: { level: WriteLevel; signedIn: boolean }) {
  const navigate = useNavigate();
  const practice = useWritePractice(level, signedIn);
  const quiz = useStrokeQuiz(practice.selected);
  const { facts, failed, retry } = useCharacterFacts(practice.candidates);

  if (practice.view === "result" && practice.outcome) {
    return (
      <WriteResultView
        character={practice.selected}
        facts={facts[practice.selected]}
        outcome={practice.outcome}
        signedIn={signedIn}
        status={practice.status}
        errorMessage={practice.errorMessage}
        onDone={() => navigate(hsk_page)}
        onNext={practice.next}
      />
    );
  }

  return (
    <WritePracticeView
      level={level}
      candidates={practice.candidates}
      facts={facts}
      factsFailed={failed}
      onRetryFacts={retry}
      selected={practice.selected}
      onSelect={practice.select}
      canvasRef={quiz.canvasRef}
      strokeData={quiz.status}
      written={quiz.written}
      total={quiz.total}
      mistakes={quiz.mistakes}
      playing={quiz.playing}
      status={practice.status}
      errorMessage={practice.errorMessage}
      onClear={quiz.clear}
      onShowStrokes={quiz.showStrokes}
      onCheck={() => void practice.check(quiz)}
      onGrade={(grade) => void practice.grade(grade)}
    />
  );
}

export function WritingPracticePage() {
  // The title row holds Back, so the shell draws no Menu beside it.
  useHideMenu();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const signedIn = isAuthenticated && !isLoading;
  const goal = useHskGoal(signedIn);
  const level = goal.level ?? 1;

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <TitleWithBack onBack={() => navigate(hsk_page)}>
          <PageHeader title={WRITE_TITLE} />
        </TitleWithBack>
        {isLoading || goal.status === "loading" ? (
          <p role="status" className="font-sm text-secondary m-0">
            Loading…
          </p>
        ) : (
          <WritingScreen key={level} level={level} signedIn={signedIn} />
        )}
      </PageStack>
    </PageShell>
  );
}
