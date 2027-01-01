/**
 * @file features/quick-test/components/QuickTestResultView.tsx
 * @description Presentational quick test result (Epic 55 / Story 55-14; `quick-result` frame, Focus `detail`). A
 * signed-in learner sees the count of marked words; the note says the mark can be undone in Progress. A guest sees the sign-in prompt instead, since the result is not stored for a guest. "Back to HSK" leaves.
 */
import { Alert, Button, Stack } from "@coji831/spine-react";
import type { QuickTestSubmitData } from "@mandarin/shared-types";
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
      <Alert tone="neutral" title={markedNote(marked)} />
      <Button variant="primary" onClick={onBackToHsk}>
        Back to HSK
      </Button>
    </Stack>
  );
}
