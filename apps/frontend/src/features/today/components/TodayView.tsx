/**
 * @file features/today/components/TodayView.tsx
 * @description The signed-in Today screen on `/` (Epic 51 / Story 51-4): the everyday and HSK views. The frame is the
 *   title row (the global Menu sits in `AppTopBar`), the focus toggle, the plan card, the full-width primary Start
 *   (to `session_page`), then the secondary block: "Practise speaking" for everyday, "HSK shortcuts" for HSK.
 *
 * The plan card reads the daily step list (`GET /v1/assistant/daily-steps`). While the list loads or after it fails,
 * the card is not drawn: the loading and error screens are story 51-5. The HSK shortcuts link to the existing pages
 * until epic 55 rebuilds them (question 10).
 */
import { useNavigate } from "react-router-dom";
import { Box } from "@coji831/spine-react";
import type { DailyStep, DailyStepList, Focus } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import { hsk_page, session_page, speak_page, test_mock, write_page } from "shared/constants";
import { useTodayView } from "../hooks/useTodayView";
import { stepLine } from "../utils/stepLine";

export function TodayView() {
  const navigate = useNavigate();
  const { focus, setFocus, stepList, stepListStatus } = useTodayView();

  return (
    <PageStack size="default">
      <PageHeader title="Today" />

      <div role="group" aria-label="Focus" className="flex gap-sm">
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

      {stepListStatus === "ready" && stepList ? <TodayPlanCard stepList={stepList} /> : null}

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
          <div className="flex gap-sm">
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
        {lines.length === 0
          ? "Nothing due today"
          : `About ${stepList.totalEstimateMinutes} minutes`}
      </h2>
      {lines.length > 0 ? <p className="font-sm text-secondary m-0">{lines.join(" · ")}</p> : null}
    </Box>
  );
}
