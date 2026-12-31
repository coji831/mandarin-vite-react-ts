/**
 * @file features/quick-test/components/QuickTestResultView.tsx
 * @description Presentational quick test result (Epic 55 / Story 55-14; `quick-result` frame, Focus `detail`). A
 * signed-in learner sees the count of marked words and an info Alert with a link to Progress, where the mark can be
 * undone. A guest sees the sign-in prompt instead, since the result is not stored for a guest. "Back to HSK" leaves.
 */
import { Link } from "react-router-dom";
import { Alert, Button, Stack, TextLink } from "@coji831/spine-react";
import type { QuickTestSubmitData } from "@mandarin/shared-types";
import { progress_page } from "shared/constants";
import { QUICK_TEST_SIGN_IN_COPY, markedNote } from "../constants";

export interface QuickTestResultViewProps {
  isAuthenticated: boolean;
  result: QuickTestSubmitData | null;
  onBackToHsk: () => void;
  onSignIn: () => void;
}

export function QuickTestResultView({
  isAuthenticated,
  result,
  onBackToHsk,
  onSignIn,
}: QuickTestResultViewProps) {
  if (!isAuthenticated || !result) {
    return (
      <Stack gap="md">
        <p className="m-0">{QUICK_TEST_SIGN_IN_COPY}</p>
        <Stack direction="row" gap="sm" justify="end" wrap>
          <Button variant="secondary" onClick={onBackToHsk}>
            Back to HSK
          </Button>
          <Button variant="primary" onClick={onSignIn}>
            Sign in
          </Button>
        </Stack>
      </Stack>
    );
  }

  const marked = result.markedWordIds.length;
  return (
    <Stack gap="md">
      <Alert tone="neutral" title={markedNote(marked)}>
        {marked > 0 ? (
          <TextLink asChild>
            <Link to={progress_page}>Undo in Progress</Link>
          </TextLink>
        ) : null}
      </Alert>
      <Stack direction="row" gap="sm" justify="end" wrap>
        <Button variant="primary" onClick={onBackToHsk}>
          Back to HSK
        </Button>
      </Stack>
    </Stack>
  );
}
