/**
 * @file TypingDrill.tsx
 * @description The Pinyin typing drill at `/read/typing` (Epic 54 / Story 54-5): one Hanzi word,
 * a Pinyin field, "Show answer" (pinyin and meaning), "Next" (hidden on the last word), and
 * "Done" / "Back" to the read list. The states are the `typing` frame's: loading, error
 * (`reader-error` notice), and no words. Props only; useTypingDrill holds the state.
 */
import { Alert, Box, Button, FormField, Input } from "@coji831/spine-react";
import type { TypingWord } from "../utils/typingDrill";
import type { TypingDrillStatus } from "../hooks/useTypingDrill";

export type TypingDrillProps = {
  status: TypingDrillStatus;
  current: TypingWord | null;
  isLast: boolean;
  typed: string;
  onTypedChange: (value: string) => void;
  revealed: boolean;
  onToggleAnswer: () => void;
  /** `undefined` while the meaning loads, `null` when there is none. */
  meaning: string | null | undefined;
  onNext: () => void;
  onRetry: () => void;
  /** Back and Done both return to the read list. */
  onLeave: () => void;
};

/** The answer for the word on screen: its pinyin, then its meaning once it loads. */
function Answer({ pinyin, meaning }: { pinyin: string; meaning: string | null | undefined }) {
  const line = typeof meaning === "string" ? `${pinyin} · ${meaning}` : pinyin;
  return (
    <Box variant="card" padding="md">
      <p className="m-0">{line}</p>
    </Box>
  );
}

function DrillBody({
  current,
  isLast,
  typed,
  onTypedChange,
  revealed,
  onToggleAnswer,
  meaning,
  onNext,
}: Pick<
  TypingDrillProps,
  | "current"
  | "isLast"
  | "typed"
  | "onTypedChange"
  | "revealed"
  | "onToggleAnswer"
  | "meaning"
  | "onNext"
>) {
  if (current === null) return null;
  return (
    <div className="flex-col gap-md">
      <p className="m-0 font-4xl text-center" lang="zh-Hans">
        {current.glyph}
      </p>
      <FormField id="typing-pinyin" label="Pinyin">
        <Input
          value={typed}
          onChange={(event) => onTypedChange(event.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </FormField>
      <Button variant="secondary" size="md" aria-expanded={revealed} onClick={onToggleAnswer}>
        Show answer
      </Button>
      {revealed && <Answer pinyin={current.pinyin} meaning={meaning} />}
      {!isLast && (
        <Button variant="secondary" size="md" onClick={onNext}>
          Next
        </Button>
      )}
    </div>
  );
}

export function TypingDrill(props: TypingDrillProps) {
  const { status, onRetry, onLeave } = props;
  let content;
  if (status === "error") {
    content = (
      <Alert tone="neutral" title="This text could not be loaded.">
        <Button variant="primary" size="md" onClick={onRetry}>
          Try again
        </Button>
      </Alert>
    );
  } else if (status === "loading") {
    content = (
      <Box variant="card" padding="md" role="status" aria-label="Loading words">
        <p className="m-0">Loading…</p>
      </Box>
    );
  } else if (status === "empty") {
    content = <Alert tone="neutral" title="No words yet. Read a text first." />;
  } else {
    content = <DrillBody {...props} />;
  }

  return (
    <div className="flex-col gap-md w-full">
      <div className="flex-align-center gap-sm">
        <Button variant="secondary" size="md" onClick={onLeave}>
          Back
        </Button>
        <h1 className="font-2xl fw-600 m-0 flex-1">Type the Pinyin</h1>
      </div>
      {content}
      <Button variant="primary" size="md" onClick={onLeave}>
        Done
      </Button>
    </div>
  );
}
