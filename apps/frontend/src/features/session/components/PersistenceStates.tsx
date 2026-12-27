/**
 * @file features/session/components/PersistenceStates.tsx
 * @description The sign-in ended state of the daily run (Epic 51 / Story 51-9, screen `session-expired`): a neutral alert
 *   and "Sign in and continue" to the login page, which returns to `/session` (`location.state.from`) after sign-in. The
 *   kept answers stay in the device outbox; the saved position stays on the server. The save-failure frame (`session-savefail`) is drawn by `SessionRunView` with `RunFrame`.
 */
import { useNavigate } from "react-router-dom";
import { Alert } from "@coji831/spine-react";
import { Button, PageShell, PageStack } from "shared/components";
import { login_page, session_page } from "shared/constants";
import { RUN_COPY } from "../constants/runCopy";

export function SignInEndedView() {
  const navigate = useNavigate();
  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <Alert tone="neutral" title={RUN_COPY.signInEnded} />
        <Button
          variant="primary"
          onClick={() => navigate(login_page, { state: { from: session_page } })}
        >
          {RUN_COPY.signInAndContinue}
        </Button>
      </PageStack>
    </PageShell>
  );
}
