/**
 * @file features/today/components/TodayResumeView.tsx
 * @description The resume screen on `/` (Epic 51 / Story 51-9, `today-resume`): "Your session is saved", the steps left, the
 *   primary "Continue session" (to `/session`, which restores the saved position) and "Read something" (to `/read`).
 */
import { useNavigate } from "react-router-dom";
import type { SessionRunSnapshot } from "@mandarin/shared-types";
import { runStepsLeft } from "features/session";
import { Button, PageHeader, PageStack } from "shared/components";
import { read_page, session_page } from "shared/constants";
import { RESUME_CONTINUE, RESUME_READ, RESUME_TITLE, resumeStepsLeft } from "../constants/copy";

export function TodayResumeView({ savedRun }: { savedRun: SessionRunSnapshot }) {
  const navigate = useNavigate();
  const stepsLeft = runStepsLeft(savedRun.itemIndex, savedRun.step);

  return (
    <PageStack size="default">
      <PageHeader title={RESUME_TITLE} />
      <p className="font-sm text-secondary m-0">{resumeStepsLeft(stepsLeft)}</p>
      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(session_page)}>
        {RESUME_CONTINUE}
      </Button>
      <Button variant="secondary" onClick={() => navigate(read_page)}>
        {RESUME_READ}
      </Button>
    </PageStack>
  );
}
