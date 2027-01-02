/**
 * @file features/today/components/TodayView.tsx
 * @description The signed-in Today screen on `/` (Epic 51 / Stories 51-4 and 51-5). `resolveTodayScreen` picks the
 *   screen: loading, error and done are the state views in `TodayStateViews`; offline and ready draw the everyday or
 *   HSK frame: the title row (the global Menu sits in `AppTopBar`), the offline notice when offline, the focus toggle,
 *   the plan card when steps are due, the full-width primary Start (to `session_page`), then the secondary block:
 *   "Practise speaking" for everyday under this week's minutes in a card (Epic 56 / Story
 *   56-7; only the button until the speaking status is read, or when it cannot be), "HSK shortcuts" for HSK. A saved daily run shows the resume screen instead
 *   (`TodayResumeView`, story 51-9). A guest sample rating still waiting for the account shows the carry-failed notice
 *   above the plan card, with Try again (Epic 52 / Story 52-6). A skipped first-visit step shows one note above the plan
 *   card, on the plan view only: the focus note after the start question was skipped (no focus toggle), or the
 *   listening note after the tone step was skipped (Epic 52 / Story 52-7).
 *
 * The HSK shortcuts go to the epic 55 pages: writing (`write_page`), the mock intro (`test_mock`), the HSK page
 *   (`hsk_page`) and HSK grammar (`hsk_grammar`), not the retired exam-prep page (Epic 55 / Story 55-16).
 */
import { useAuth } from "features/auth";
import { useGuestSampleCarry } from "features/first-visit";
import { readRunSummary } from "features/session";
import { useSpeakingStatus } from "features/speaking-guardrail";
import { useNavigate } from "react-router-dom";
import { Alert, Box } from "@coji831/spine-react";
import type { DailyStepList, Focus } from "@mandarin/shared-types";
import { Button, PageHeader, PageStack } from "shared/components";
import {
  hsk_grammar,
  hsk_page,
  session_page,
  speak_page,
  start_page,
  start_tone,
  test_mock,
  write_page,
} from "shared/constants";
import {
  CARRY_FAILED_TITLE,
  CARRY_RETRY_LABEL,
  NOTE_FOCUS_LABEL,
  NOTE_FOCUS_TITLE,
  NOTE_LISTENING_LABEL,
  NOTE_LISTENING_TITLE,
  OFFLINE_TITLE,
  PRACTISE_SPEAKING_LABEL,
  speakingWeekLine,
} from "../constants/copy";
import { useTodayView } from "../hooks/useTodayView";
import { resolveTodayScreen } from "../utils/todayScreen";
import { resolveTodayNote, type TodayNote } from "../utils/todayNote";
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
    firstRun,
  } = useTodayView();
  const { user } = useAuth();
  const carry = useGuestSampleCarry(user?.id ?? null);
  const note = resolveTodayNote({ carryFailed: carry.failed, firstRun });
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
      note={note}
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
  /** The one skipped-step note (Epic 52 / Story 52-7), or null. Drawn on the plan view only. */
  note: TodayNote | null;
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
  note,
}: TodayPlanViewProps) {
  const navigate = useNavigate();
  // The focus note means no focus is saved yet, so it draws no focus toggle (wireframe `today-nofocus`).
  const showNote = !offline && note !== null;

  return (
    <PageStack size="default">
      <PageHeader title="Today" />

      {offline ? <Alert tone="neutral" title={OFFLINE_TITLE} /> : null}

      {carryFailed ? (
        <Alert tone="neutral" title={CARRY_FAILED_TITLE}>
          <Button variant="secondary" loading={carrySending} onClick={onRetryCarry}>
            {CARRY_RETRY_LABEL}
          </Button>
        </Alert>
      ) : null}

      {offline || carryFailed || note === "focus" ? null : (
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

      {showNote && note === "focus" ? (
        <Alert tone="neutral" title={NOTE_FOCUS_TITLE}>
          <Button variant="secondary" onClick={() => navigate(start_page)}>
            {NOTE_FOCUS_LABEL}
          </Button>
        </Alert>
      ) : null}

      {showNote && note === "listening" ? (
        <Alert tone="neutral" title={NOTE_LISTENING_TITLE}>
          <Button variant="secondary" onClick={() => navigate(start_tone)}>
            {NOTE_LISTENING_LABEL}
          </Button>
        </Alert>
      ) : null}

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
        // The note frames draw Start as the last control.
        carryFailed || note !== null ? null : (
          <TodaySpeakingBlock />
        )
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
            <Button
              variant="secondary"
              className="flex-1 min-w-0"
              onClick={() => navigate(hsk_grammar)}
            >
              Grammar
            </Button>
          </div>
        </Box>
      )}
    </PageStack>
  );
}

/** The everyday speaking block (frame `today-everyday`). Mounted only where it shows, so no other view reads status. */
function TodaySpeakingBlock() {
  const navigate = useNavigate();
  const { status } = useSpeakingStatus({ isGuest: false });

  const button = (
    <Button variant="secondary" onClick={() => navigate(speak_page)}>
      {PRACTISE_SPEAKING_LABEL}
    </Button>
  );
  if (!status) return button;

  return (
    <Box variant="card" padding="md" className="flex-col gap-sm w-full">
      <p className="font-md text-primary m-0">
        {speakingWeekLine(status.weekMinutes, status.targetMinutes)}
      </p>
      {button}
    </Box>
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
