/**
 * @file features/today/components/TodayView.tsx
 * @description The signed-in Today screen on `/` (Epic 51 / Stories 51-4 and 51-5). `resolveTodayScreen` picks the
 *   screen: loading, error and done are the state views in `TodayStateViews`; offline and ready draw the everyday or
 *   HSK frame: the title row (the global Menu sits in `AppTopBar`), the offline notice when offline, the focus toggle,
 *   the plan card when steps are due, the full-width primary Start (to `session_page`), then the secondary block:
 *   "Practise speaking" for everyday, "HSK shortcuts" for HSK. A saved daily run shows the resume screen instead
 *   (`TodayResumeView`, story 51-9).
 *
 * The HSK shortcuts link to the existing pages until epic 55 rebuilds them (question 10).
 */
import { useNavigate } from "react-router-dom";
import { Alert, Box } from "@coji831/spine-react";
import type { DailyStep, DailyStepList, Focus } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import { hsk_page, session_page, speak_page, test_mock, write_page } from "shared/constants";
import { OFFLINE_TITLE } from "../constants/copy";
import { useTodayView } from "../hooks/useTodayView";
import { resolveTodayScreen } from "../utils/todayScreen";
import { stepLine } from "../utils/stepLine";
import { TodayDoneView, TodayErrorView, TodayLoadingView } from "./TodayStateViews";
import { TodayResumeView } from "./TodayResumeView";

export function TodayView() {
  const {
    focus,
    setFocus,
    stepList,
    stepListStatus,
    online,
    reloadStepList,
    savedRun,
    savedRunStatus,
  } = useTodayView();
  const screen = resolveTodayScreen({
    online,
    stepListStatus,
    stepList,
    savedRun,
    savedRunStatus,
  });

  if (screen === "loading") return <TodayLoadingView />;
  if (screen === "error") return <TodayErrorView onRetry={reloadStepList} />;
  if (screen === "resume" && savedRun) return <TodayResumeView savedRun={savedRun} />;
  if (screen === "done") return <TodayDoneView />;
  return (
    <TodayPlanView
      focus={focus}
      setFocus={setFocus}
      stepList={stepList}
      offline={screen === "offline"}
    />
  );
}

interface TodayPlanViewProps {
  focus: Focus;
  setFocus: (next: Focus) => Promise<void>;
  stepList: DailyStepList | null;
  offline: boolean;
}

function TodayPlanView({ focus, setFocus, stepList, offline }: TodayPlanViewProps) {
  const navigate = useNavigate();

  return (
    <PageStack size="default">
      <PageHeader title="Today" />

      {offline ? <Alert tone="warn" title={OFFLINE_TITLE} /> : null}

      <div role="group" aria-label="Focus" className="flex flex-wrap gap-sm">
        <Button
          variant={focus === "everyday" ? "control-active" : "control"}
          aria-pressed={focus === "everyday"}
          onClick={() => void setFocus("everyday")}
        >
          Everyday
        </Button>
        <Button
          variant={focus === "hsk" ? "control-active" : "control"}
          aria-pressed={focus === "hsk"}
          onClick={() => void setFocus("hsk")}
        >
          HSK
        </Button>
      </div>

      {stepList && stepList.steps.length > 0 ? <TodayPlanCard stepList={stepList} /> : null}

      <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(session_page)}>
        Start
      </Button>

      {focus === "everyday" ? (
        <Button variant="secondary" onClick={() => navigate(speak_page)}>
          Practise speaking
        </Button>
      ) : (
        <section aria-labelledby="today-hsk-shortcuts-title" className="flex flex-col gap-sm">
          <h2 id="today-hsk-shortcuts-title" className="font-lg fw-600 text-primary m-0">
            HSK shortcuts
          </h2>
          <div className="flex flex-wrap gap-sm">
            <Button variant="secondary" onClick={() => navigate(write_page)}>
              Writing
            </Button>
            <Button variant="secondary" onClick={() => navigate(test_mock)}>
              Mock exam
            </Button>
            <Button variant="secondary" onClick={() => navigate(hsk_page)}>
              Words left
            </Button>
          </div>
        </section>
      )}
    </PageStack>
  );
}

function TodayPlanCard({ stepList }: { stepList: DailyStepList }) {
  const lines = stepList.steps.map((step: DailyStep) => stepLine(step));
  return (
    <Box as="section" variant="card" padding="lg" aria-labelledby="today-plan-title">
      <h2 id="today-plan-title" className="font-lg fw-600 text-primary m-0">
        About {stepList.totalEstimateMinutes} minutes
      </h2>
      <p className="font-sm text-secondary m-0">{lines.join(" · ")}</p>
    </Box>
  );
}
