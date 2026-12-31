/**
 * @file pages/learn/exam-prep/ExamMockIntroPage.tsx
 * @description Route container for `/test/mock` (Epic 46 Story 46-7; Epic 55 Story 55-12; `detail` archetype, Focus).
 * The intro: 40 questions, about 20 minutes, optional, and it locks nothing. "Begin" starts the whole mock and goes to
 * the question screen; "Not now" and "Close" return to HSK.
 */
import { Button } from "@coji831/spine-react";
import { useNavigate } from "react-router-dom";
import { ExamIntroView, useExamIntro } from "features/exam-prep";
import { PageHeader, PageShell, PageStack } from "shared/components";
import { hsk_page, test_mock_question } from "shared/constants";

export function ExamMockIntroPage() {
  const navigate = useNavigate();
  const intro = useExamIntro(() => navigate(test_mock_question));

  return (
    <PageShell archetype="detail">
      <PageStack>
        <PageHeader title={`HSK ${intro.level} mock`}>
          <Button variant="secondary" onClick={() => navigate(hsk_page)}>
            Close
          </Button>
        </PageHeader>
        <ExamIntroView
          status={intro.status}
          onBegin={intro.begin}
          onNotNow={() => navigate(hsk_page)}
        />
      </PageStack>
    </PageShell>
  );
}
