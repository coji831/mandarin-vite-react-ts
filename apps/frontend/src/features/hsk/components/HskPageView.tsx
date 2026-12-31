/**
 * @file features/hsk/components/HskPageView.tsx
 * @description The HSK page's frames (Epic 55 / Story 55-8): the level picker, the counts, the resume line, and the
 *   loading, error, guest and new states. Copy and controls follow the `hsk`, `hsk-guest`, `hsk-new` and `hsk-resume`
 *   frames. Presentational: the hook owns the data and the navigation targets are route constants from `paths.ts`.
 */
import { Link, useNavigate } from "react-router-dom";
import type { HskGoalLevel, ProgressSummary } from "@mandarin/shared-types";
import { Alert, Box, Empty, RadioGroup, TextLink } from "@coji831/spine-react";
import { Button, PageLinks } from "shared/components";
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
import "./HskPageView.css";

export interface HskPageViewProps {
  view: HskView;
  level: HskGoalLevel;
  onLevelChange: (level: HskGoalLevel) => void;
  summary: ProgressSummary | null;
  hasSavedRun: boolean;
  /** A Fast Casual learner has a path to switch; the link is offered on every frame that has practice links. */
  isFastCasual: boolean;
  onRetry: () => void;
  /** The last level choice was not saved; the previous goal stays on the picker. */
  saveFailed: boolean;
  onRetrySave: () => void;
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

const WRITING_AND_TESTS = [
  { label: "Writing practice", to: write_page },
  { label: "Mock exam", to: test_mock },
];

/**
 * The links a frame offers. "Grammar by level" is on the signed-in frame only, as the `hsk-guest` frame has none.
 * The study-path switch is for a Fast Casual learner only.
 */
function practiceLinks(isFastCasual: boolean, withGrammar: boolean) {
  const base = withGrammar
    ? [...WRITING_AND_TESTS, { label: "Grammar by level", to: hsk_grammar }]
    : WRITING_AND_TESTS;
  return isFastCasual ? [...base, { label: "Switch your study path", to: hsk_bridge }] : base;
}

function LevelPicker({
  level,
  onChange,
}: {
  level: HskGoalLevel;
  onChange: (level: HskGoalLevel) => void;
}) {
  return (
    <RadioGroup
      name="hsk-level"
      label="HSK level"
      layout="horizontal"
      className="hsk-level-picker"
      value={String(level)}
      options={HSK_GOAL_LEVEL_CHOICES.map((choice) => ({
        value: String(choice),
        label: `HSK ${choice}`,
      }))}
      onChange={(value) => onChange(Number(value) as HskGoalLevel)}
    />
  );
}

/** The counts of a loaded summary. Every number is read from Progress; none is typed here. */
function CountsCard({ summary }: { summary: ProgressSummary }) {
  return (
    <Box variant="card-elevated" className="flex-col gap-xs w-full">
      <p className="font-sm text-primary m-0">
        Read: {summary.words.read} of {summary.words.total} words
      </p>
      <p className="font-sm text-secondary m-0">{wordsLeft(summary)} words left</p>
      <p className="font-sm text-primary m-0">
        Write: {summary.characters.write} of {summary.characters.total} characters
      </p>
    </Box>
  );
}

export function HskPageView({
  view,
  level,
  onLevelChange,
  summary,
  hasSavedRun,
  isFastCasual,
  onRetry,
  saveFailed,
  onRetrySave,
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
        <PageLinks label="More HSK practice" links={practiceLinks(isFastCasual, false)} />
      </div>
    );
  }

  if (view === "new") {
    return (
      <div className="flex-col gap-md">
        <Empty
          title="No HSK words studied yet"
          description="Nothing studied at HSK 1 yet."
          action={
            <Button variant="primary" onClick={() => navigate(session_page)}>
              Start HSK 1
            </Button>
          }
        />
        <TextLink asChild>
          <Link to={quick_test_intro}>I know some: take a quick test</Link>
        </TextLink>
      </div>
    );
  }

  if (view === "guest") {
    return (
      <div className="flex-col gap-md">
        <LevelPicker level={level} onChange={onLevelChange} />
        {saveFailed ? <SaveError onRetrySave={onRetrySave} /> : null}
        <p className="font-sm text-secondary m-0">Nothing studied yet</p>
        <Button variant="primary" onClick={() => navigate(session_page)}>
          Try a sample
        </Button>
        <PageLinks label="More HSK practice" links={practiceLinks(isFastCasual, false)} />
      </div>
    );
  }

  return (
    <div className="flex-col gap-md">
      <LevelPicker level={level} onChange={onLevelChange} />
      {saveFailed ? <SaveError onRetrySave={onRetrySave} /> : null}
      {hasSavedRun ? (
        <Alert tone="neutral" title="Your session is saved">
          <Button variant="primary" onClick={() => navigate(session_page)}>
            Continue session
          </Button>
        </Alert>
      ) : null}
      {summary ? <CountsCard summary={summary} /> : null}
      <Button variant="primary" onClick={() => navigate(session_page)}>
        Study what is left
      </Button>
      <PageLinks label="More HSK practice" links={practiceLinks(isFastCasual, true)} />
    </div>
  );
}
