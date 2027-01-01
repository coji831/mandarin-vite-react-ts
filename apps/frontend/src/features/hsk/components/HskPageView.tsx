/**
 * @file features/hsk/components/HskPageView.tsx
 * @description The HSK page's frames (Epic 55 / Story 55-8): the level picker, the counts, the saved-session frame, and the
 *   loading, error, guest and new states. Copy and controls follow the `hsk`, `hsk-guest`, `hsk-new` and `hsk-resume`
 *   frames. Presentational: the hook owns the data and the navigation targets are route constants from `paths.ts`.
 */
import { Link, useNavigate } from "react-router-dom";
import type { HskGoalLevel, HskLevelTotals, ProgressSummary } from "@mandarin/shared-types";
import { Alert, Box, Button as SpineButton, Empty } from "@coji831/spine-react";
import { Button, PickRow } from "shared/components";
import {
  hsk_bridge,
  hsk_grammar,
  quick_test_intro,
  session_page,
  test_mock,
  write_page,
} from "shared/constants";
import type { HskView } from "../utils/hskView";
import { wordsLeft } from "../utils/hskView";
import { HSK_GOAL_LEVEL_CHOICES } from "../services/hskGoalStorage";

export interface HskPageViewProps {
  view: HskView;
  level: HskGoalLevel;
  onLevelChange: (level: HskGoalLevel) => void;
  summary: ProgressSummary | null;
  /** The size of the level, for the guest frame; null until it is read. */
  totals: HskLevelTotals | null;
  /** A Fast Casual learner has a path to switch; the link is offered on every frame that has practice links. */
  isFastCasual: boolean;
  onRetry: () => void;
  /** The last level choice was not saved; the previous goal stays on the picker. */
  saveFailed: boolean;
  onRetrySave: () => void;
  /** Leaves the saved-session frame for the level view. */
  onBackToLevel: () => void;
}

/** The save error: the choice was not kept, and the previous goal stays selected (`hsk-guest` error frame). */
function SaveError({ onRetrySave }: { onRetrySave: () => void }) {
  return (
    <Alert tone="error" title="We could not save your choice">
      <Button variant="secondary" onClick={onRetrySave}>
        Try again
      </Button>
    </Alert>
  );
}

const CARD = "flex-col gap-sm w-full";

function LevelPicker({
  level,
  onChange,
}: {
  level: HskGoalLevel;
  onChange: (level: HskGoalLevel) => void;
}) {
  return (
    <PickRow
      name="hsk-level"
      label="HSK level"
      columns={2}
      value={String(level)}
      options={HSK_GOAL_LEVEL_CHOICES.map((choice) => ({
        value: String(choice),
        label: `HSK ${choice}`,
      }))}
      onChange={(value) => onChange(Number(value) as HskGoalLevel)}
    />
  );
}

/** Full-width links to the other HSK pages; the study-path switch is for a Fast Casual learner only. */
function PracticeButtons({
  pages,
  isFastCasual,
}: {
  pages: readonly { label: string; to: string }[];
  isFastCasual: boolean;
}) {
  const all = isFastCasual
    ? [...pages, { label: "Switch your study path", to: hsk_bridge }]
    : pages;
  return (
    <>
      {all.map((page) => (
        <SpineButton asChild key={page.to} variant="secondary">
          <Link to={page.to}>{page.label}</Link>
        </SpineButton>
      ))}
    </>
  );
}

const WRITING = { label: "Writing practice", to: write_page };
const MOCK = { label: "Mock exam", to: test_mock };
const GRAMMAR = { label: "Grammar by level", to: hsk_grammar };

export function HskPageView({
  view,
  level,
  onLevelChange,
  summary,
  totals,
  isFastCasual,
  onRetry,
  saveFailed,
  onRetrySave,
  onBackToLevel,
}: HskPageViewProps) {
  const navigate = useNavigate();

  if (view === "loading") {
    return (
      <p role="status" className="font-sm text-secondary m-0">
        Loading HSK…
      </p>
    );
  }

  if (view === "error") {
    return (
      <div className="flex-col gap-md">
        <Alert tone="error" title="HSK could not load.">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </Alert>
        <PracticeButtons pages={[WRITING, MOCK]} isFastCasual={isFastCasual} />
      </div>
    );
  }

  if (view === "resume") {
    return (
      <div className="flex-col gap-md">
        <p role="status" className="font-md text-primary m-0">
          Your session is saved
        </p>
        <Button variant="primary" onClick={() => navigate(session_page)}>
          Continue session
        </Button>
        <Button variant="secondary" onClick={onBackToLevel}>
          Back to HSK level
        </Button>
      </div>
    );
  }

  if (view === "new") {
    return (
      <div className="flex-col gap-md">
        <Empty
          title={`Nothing studied at HSK ${level} yet.`}
          action={
            <Button variant="primary" className="w-full" onClick={() => navigate(session_page)}>
              Start HSK {level}
            </Button>
          }
        />
        <PracticeButtons
          pages={[{ label: "I know some: take a quick test", to: quick_test_intro }]}
          isFastCasual={isFastCasual}
        />
      </div>
    );
  }

  if (view === "guest") {
    return (
      <div className="flex-col gap-md">
        <LevelPicker level={level} onChange={onLevelChange} />
        {saveFailed ? <SaveError onRetrySave={onRetrySave} /> : null}
        <Box variant="card-elevated" className={CARD}>
          {totals ? (
            <p className="font-sm text-primary m-0">
              HSK {level}: 0 of {totals.words} words
            </p>
          ) : null}
          <p className="font-sm text-secondary m-0">Nothing studied yet</p>
        </Box>
        <Button variant="primary" onClick={() => navigate(session_page)}>
          Try a sample
        </Button>
        <PracticeButtons pages={[MOCK, WRITING]} isFastCasual={isFastCasual} />
      </div>
    );
  }

  return (
    <div className="flex-col gap-md">
      <LevelPicker level={level} onChange={onLevelChange} />
      {saveFailed ? <SaveError onRetrySave={onRetrySave} /> : null}
      {summary ? (
        <Box variant="card-elevated" className={CARD}>
          <p className="font-sm text-primary m-0">
            Read: {summary.words.read} of {summary.words.total} words
          </p>
          <p className="font-sm text-primary m-0">
            Write: {summary.characters.write} of {summary.characters.total} characters
          </p>
          <p className="font-sm text-secondary m-0">{wordsLeft(summary)} words left</p>
          <Button variant="primary" onClick={() => navigate(session_page)}>
            Study what is left
          </Button>
        </Box>
      ) : null}
      <Box variant="card-elevated" className={CARD}>
        <PracticeButtons pages={[WRITING, MOCK, GRAMMAR]} isFastCasual={isFastCasual} />
      </Box>
    </div>
  );
}
