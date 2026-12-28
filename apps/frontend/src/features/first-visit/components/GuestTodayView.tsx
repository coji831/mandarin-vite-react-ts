/**
 * @file features/first-visit/components/GuestTodayView.tsx
 * @description Presentational guest Today at `/` (Epic 52 / Story 52-5). `done` false is `today-guest` (the sample offer:
 *   Try it, Create account, I have an account); `done` true is `today-guest-done` (the sample record: Create account,
 *   Sign in, Read something). No listening practice link: guests have no path to it. No state of its own.
 */
import { Box } from "@coji831/spine-react";
import { Button, PageHeader, PageStack } from "shared/components";
import { GUEST_TODAY_COPY } from "../constants";

export interface GuestTodayViewProps {
  done: boolean;
  onTry: () => void;
  onCreateAccount: () => void;
  onSignIn: () => void;
  onRead: () => void;
}

export function GuestTodayView({
  done,
  onTry,
  onCreateAccount,
  onSignIn,
  onRead,
}: GuestTodayViewProps) {
  return (
    <PageStack size="default">
      <PageHeader
        title={GUEST_TODAY_COPY.title}
        description={done ? undefined : GUEST_TODAY_COPY.intro}
      />
      {done ? (
        <Box as="section" variant="card" padding="md">
          <p className="font-md text-primary m-0">{GUEST_TODAY_COPY.doneSummary}</p>
          <p className="font-sm text-secondary m-0">{GUEST_TODAY_COPY.doneKept}</p>
        </Box>
      ) : (
        <Box as="section" variant="card" padding="md">
          <p className="font-md text-primary m-0">{GUEST_TODAY_COPY.sampleLength}</p>
          <p className="font-sm text-secondary m-0">{GUEST_TODAY_COPY.sampleContent}</p>
        </Box>
      )}
      {done ? (
        <div className="flex-col gap-sm">
          <Button variant="primary" size="lg" className="w-full" onClick={onCreateAccount}>
            {GUEST_TODAY_COPY.createAccount}
          </Button>
          <div className="flex items-center gap-sm flex-wrap">
            <Button variant="secondary" onClick={onSignIn}>
              {GUEST_TODAY_COPY.signIn}
            </Button>
            <Button variant="secondary" onClick={onRead}>
              {GUEST_TODAY_COPY.readSomething}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex-col gap-sm">
          <Button variant="primary" size="lg" className="w-full" onClick={onTry}>
            {GUEST_TODAY_COPY.tryIt}
          </Button>
          <div className="flex items-center gap-sm flex-wrap">
            <Button variant="secondary" onClick={onCreateAccount}>
              {GUEST_TODAY_COPY.createAccount}
            </Button>
            <Button variant="secondary" onClick={onSignIn}>
              {GUEST_TODAY_COPY.haveAccount}
            </Button>
          </div>
        </div>
      )}
    </PageStack>
  );
}
