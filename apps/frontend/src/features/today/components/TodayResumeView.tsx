/**
 * @file features/today/components/TodayResumeView.tsx
 * @description The resume screen on `/` (Epic 51 / Story 51-9, `today-resume`): "Your session is saved", the parts left, the
 *   primary "Continue session" (to `/session`, which restores the saved position) and "Read something" (to `/read`).
 */
import { useNavigate } from "react-router-dom";
import { Box } from "@coji831/spine-react";
import type { Focus, SessionRunSnapshot } from "@mandarin/shared-types";
import { remainingParts } from "features/session";
import { Button, PageHeader, PageStack } from "shared/components";
import { read_page, session_page } from "shared/constants";
import { RESUME_CONTINUE, RESUME_READ, RESUME_TITLE } from "../constants/copy";

export type TodayResumeViewProps = { savedRun: SessionRunSnapshot; focus: Focus };

export function TodayResumeView({ savedRun, focus }: TodayResumeViewProps) {
  const navigate = useNavigate();
  return (
    <PageStack size="default">
      <PageHeader title="Today" />
      <p className="font-md text-success m-0">{RESUME_TITLE}</p>
      <Box as="section" variant="card" padding="lg">
        <p className="font-md text-primary m-0">{remainingParts(savedRun, focus === "hsk")}</p>
      </Box>
      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(session_page)}>
        {RESUME_CONTINUE}
      </Button>
      <Button variant="secondary" onClick={() => navigate(read_page)}>
        {RESUME_READ}
      </Button>
    </PageStack>
  );
}
