/**
 * @file pages/learn/quick-test/QuickTestQuestionPage.tsx
 * @description Route container for `/hsk/quick-test/question` (Epic 55 Story 55-14; `detail` archetype, Focus). Shows
 * one of the ten questions at a time. The last step goes to the result: a signed-in learner's answers are submitted
 * first, a guest goes straight to the sign-in prompt. With no questions loaded (opened directly), it returns to the
 * intro.
 */
import { Navigate, useNavigate } from "react-router-dom";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page, quick_test_intro, quick_test_result } from "shared/constants";
import {
  QuickTestQuestionView,
  useQuickTestQuestion,
  useQuickTestStore,
} from "features/quick-test";
import type { QuickTestQuestion } from "@mandarin/shared-types";

function QuickTestStep({ question }: { question: QuickTestQuestion }) {
  const navigate = useNavigate();
  const step = useQuickTestQuestion(question, () => navigate(quick_test_result));

  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader title={`What does ${question.chinese} mean?`} />
        <QuickTestQuestionView
          question={step.question}
          index={step.index}
          total={step.total}
          selectedOptionId={step.selectedOptionId}
          isLast={step.isLast}
          submitStatus={step.submitStatus}
          online={step.online}
          nextDisabled={step.nextDisabled}
          onSelect={step.onSelect}
          onNext={step.onNext}
          onClose={() => navigate(hsk_page)}
        />
      </PageStack>
    </PageShell>
  );
}

export function QuickTestQuestionPage() {
  const questions = useQuickTestStore((s) => s.questions);
  const index = useQuickTestStore((s) => s.index);
  const question = questions?.[index];

  if (!questions || !question) return <Navigate to={quick_test_intro} replace />;
  return <QuickTestStep question={question} />;
}
