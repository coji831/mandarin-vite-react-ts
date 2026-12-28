/**
 * @file features/today/components/TodayView.tsx
 * @description The signed-in Today screen on `/` (Epic 51 / Stories 51-4 and 51-5). `resolveTodayScreen` picks the
 *   screen: loading, error and done are the state views in `TodayStateViews`; offline and ready draw the everyday or
 *   HSK frame: the title row (the global Menu sits in `AppTopBar`), the offline notice when offline, the focus toggle,
 *   the plan card when steps are due, the full-width primary Start (to `session_page`), then the secondary block:
 *   "Practise speaking" for everyday, "HSK shortcuts" for HSK. A saved daily run shows the resume screen instead
 *   (`TodayResumeView`, story 51-9). A guest sample rating still waiting for the account shows the carry-failed notice
 *   above the plan card, with Try again (Epic 52 / Story 52-6).
 *
 * The HSK shortcuts link to the existing pages until epic 55 rebuilds them (question 10).
 */
import { useAuth } from "features/auth";
import { useGuestSampleCarry } from "features/first-visit";
import { readRunSummary } from "features/session";
import { useNavigate } from "react-router-dom";
import { Alert, Box } from "@coji831/spine-react";
import type { DailyStepList, Focus } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import { hsk_page, session_page, speak_page, test_mock, write_page } from "shared/constants";
import { CARRY_FAILED_TITLE, CARRY_RETRY_LABEL, OFFLINE_TITLE } from "../constants/copy";
import { useTodayView } from "../hooks/useTodayView";
import { resolveTodayScreen } from "../utils/todayScreen";
import { planLine } from "../utils/stepLine";
import { TodayBackView } from "./TodayBackView";
import "./TodayView.css";
import { TodayDoneView, TodayErrorView, TodayLoadingView } from "./TodayStateViews";
import { TodayResumeView } from "./TodayResumeView";

export function TodayView() {
  const {
    writeCount,
    focus,
    setFocus,
    stepList,
    stepListStatus,
    online,
    reloadStepList,
    savedRun,
    savedRunStatus,
  } = useTodayView();
  const { user } = useAuth();
  const carry = useGuestSampleCarry(user?.id ?? null);
  const screen = resolveTodayScreen({
    online,
    stepListStatus,
    stepList,
    savedRun,
    savedRunStatus,
    finishedToday: user ? readRunSummary(user.id) !== null : false,
  });

  if (screen === "loading") return <TodayLoadingView />;
  if (screen === "error") return <TodayErrorView onRetry={reloadStepList} />;
  if (screen === "resume" && savedRun) return <TodayResumeView savedRun={savedRun} focus={focus} />;
  if (screen === "back" && stepList) return <TodayBackView stepList={stepList} />;
  if (screen === "done") return <TodayDoneView />;
  return (
    <TodayPlanView
      writeCount={writeCount}
      focus={focus}
      setFocus={setFocus}
      stepList={stepList}
      offline={screen === "offline"}
      carryFailed={carry.failed}
      carrySending={carry.sending}
      onRetryCarry={() => void carry.retry()}
    />
  );
}

interface TodayPlanViewProps {
  focus: Focus;
  setFocus: (next: Focus) => Promise<void>;
  stepList: DailyStepList | null;
  offline: boolean;
  writeCount: number;
  /** The guest sample rating is still waiting to be saved to the account (Epic 52 / Story 52-6). */
  carryFailed: boolean;
  carrySending: boolean;
  onRetryCarry: () => void;
}

function TodayPlanView({
  focus,
  setFocus,
  stepList,
  offline,
  writeCount,
  carryFailed,
  carrySending,
  onRetryCarry,
}: TodayPlanViewProps) {
  const navigate = useNavigate();

  return (
    <PageStack size="default">
      <PageHeader title="Today" />

      {offline ? <Alert tone="neutral" title={OFFLINE_TITLE} /> : null}

      {carryFailed ? (
        <Box as="section" variant="card" padding="lg" aria-label="Sample not saved">
          <Alert tone="neutral" title={CARRY_FAILED_TITLE} />
          <Button variant="secondary" loading={carrySending} onClick={onRetryCarry}>
            {CARRY_RETRY_LABEL}
          </Button>
        </Box>
      ) : null}

      {offline ? null : (
        <div role="group" aria-label="Focus" className="today-row flex gap-sm">
          <Button
            className="flex-1 min-w-0"
            variant={focus === "everyday" ? "control-active" : "control"}
            aria-pressed={focus === "everyday"}
            onClick={() => void setFocus("everyday")}
          >
            Everyday
          </Button>
          <Button
            className="flex-1 min-w-0"
            variant={focus === "hsk" ? "control-active" : "control"}
            aria-pressed={focus === "hsk"}
            onClick={() => void setFocus("hsk")}
          >
            HSK
          </Button>
        </div>
      )}

      {stepList && stepList.steps.length > 0 ? (
        <TodayPlanCard
          minutes={stepList.totalEstimateMinutes}
          line={planLine(stepList, focus, writeCount)}
        />
      ) : null}

      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(session_page)}>
        Start
      </Button>

      {offline ? null : focus === "everyday" ? (
        <Button variant="secondary" onClick={() => navigate(speak_page)}>
          Practise speaking
        </Button>
      ) : (
        <Box as="section" variant="card" padding="lg" aria-labelledby="today-hsk-shortcuts-title">
          <h2 id="today-hsk-shortcuts-title" className="font-md text-primary m-0">
            HSK shortcuts
          </h2>
          <div className="today-row flex gap-sm">
            <Button
              variant="secondary"
              className="flex-1 min-w-0"
              onClick={() => navigate(write_page)}
            >
              Writing
            </Button>
            <Button
              variant="secondary"
              className="flex-1 min-w-0"
              onClick={() => navigate(test_mock)}
            >
              Mock exam
            </Button>
            <Button
              variant="secondary"
              className="flex-1 min-w-0"
              onClick={() => navigate(hsk_page)}
            >
              Words left
            </Button>
          </div>
        </Box>
      )}
    </PageStack>
  );
}

export function TodayPlanCard({ minutes, line }: { minutes: number; line: string }) {
  return (
    <Box as="section" variant="card" padding="lg" aria-labelledby="today-plan-title">
      <h2 id="today-plan-title" className="font-lg fw-600 text-primary m-0">
        About {minutes} minutes
      </h2>
      <p className="font-sm text-secondary m-0">{line}</p>
    </Box>
  );
}
