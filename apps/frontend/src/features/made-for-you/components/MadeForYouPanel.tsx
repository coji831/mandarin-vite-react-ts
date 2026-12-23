/**
 * @file features/made-for-you/components/MadeForYouPanel.tsx
 * @description Presentational Made-for-You panel (Epic 44 / Story 44-07): the guest notice, the state body, the
 * disabled-submit reason and the action row. Props only; no fetch, no store. The page composes it below the task
 * Card. Exactly ONE primary Button is rendered per state: "Build my lesson" (or "Start lesson" when a lesson is shown).
 *
 * Focus moves on the transitions the design asks for: to the polite loading status while building, to the error Alert
 * when a build fails, and to the step heading when "Start lesson" opens the in-page stepper (Epic 46 / Story 46-3:
 * Back, Next, Done; session-local, no route, no event) and on each step change. Lesson rows are not interactive.
 */
import { useEffect, useRef } from "react";
import { Alert, Badge, Box, Button, Empty, Spinner, Stack, TextLink } from "@coji831/spine-react";
import type { GeneratedItem, GeneratedItemKind } from "@mandarin/shared-types";
import { MADE_FOR_YOU_ERROR_MESSAGE } from "../constants";
import { useLessonStepper } from "../hooks/useLessonStepper";
import type { MadeForYouStatus } from "../types";
import { useHanzi } from "shared/hooks";

export interface MadeForYouPanelProps {
  status: MadeForYouStatus;
  items: GeneratedItem[];
  /** Guest-only Alert text, from the server count. Null for a signed-in learner. */
  guestNotice: string | null;
  submitDisabled: boolean;
  /** The reason the submit is disabled, stated in text. */
  submitReason: string | null;
  onBuild: () => void;
  /** Cold-start TextLink: opens the study surface. */
  onStudy: () => void;
}

const REASON_ID = "made-for-you-reason";
const LOADING_TEXT = "Building your lesson. This can take a few seconds.";
const KIND_LABEL: Record<GeneratedItemKind, string> = { word: "Word", grammar: "Grammar" };

export function MadeForYouPanel({
  status,
  items,
  guestNotice,
  submitDisabled,
  submitReason,
  onBuild,
  onStudy,
}: MadeForYouPanelProps) {
  const statusRef = useRef<HTMLParagraphElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const stepper = useLessonStepper(items.length);
  const { text, lang } = useHanzi();
  const currentItem = items[stepper.index];

  useEffect(() => {
    if (status === "loading") statusRef.current?.focus();
    if (status === "error") errorRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (stepper.active) stepRef.current?.focus();
  }, [stepper.active, stepper.index]);

  return (
    <Stack gap="md">
      {guestNotice ? (
        <Alert tone="info" title="Guest access">
          {guestNotice}
        </Alert>
      ) : null}
      <Box
        as="section"
        variant="card"
        padding="md"
        radius="lg"
        aria-label="Lesson"
        aria-busy={status === "loading"}
      >
        <Stack gap="md">
          {status === "loading" ? (
            <Stack direction="row" gap="sm" align="center">
              <Spinner size="sm" hidden />
              <p role="status" tabIndex={-1} ref={statusRef}>
                {LOADING_TEXT}
              </p>
            </Stack>
          ) : null}

          {status === "populated" && stepper.active && currentItem ? (
            <>
              <h2 tabIndex={-1} ref={stepRef}>
                {`Step ${stepper.index + 1} of ${stepper.total}`}
              </h2>
              <Box variant="item" padding="sm" radius="md">
                <Stack direction="row" gap="sm" align="center">
                  <Badge variant="surface">{KIND_LABEL[currentItem.kind]}</Badge>
                  <span lang={currentItem.kind === "word" ? lang : undefined}>
                    {text(currentItem.text)}
                  </span>
                </Stack>
              </Box>
            </>
          ) : null}

          {status === "populated" && !stepper.active ? (
            <>
              <h2>Your lesson</h2>
              <Stack as="ul" gap="xs">
                {items.map((item) => (
                  <Box
                    as="li"
                    key={`${item.kind}-${item.contentId}`}
                    variant="item"
                    padding="sm"
                    radius="md"
                  >
                    <Stack direction="row" gap="sm" align="center">
                      <Badge variant="surface">{KIND_LABEL[item.kind]}</Badge>
                      <span lang={item.kind === "word" ? lang : undefined}>{text(item.text)}</span>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </>
          ) : null}

          {status === "empty" ? (
            <Empty
              title="Study characters first"
              description="A lesson needs words or grammar you have studied. Study a few items, then come back."
              action={<TextLink onClick={onStudy}>Start studying</TextLink>}
            />
          ) : null}

          {status === "error" ? (
            <div ref={errorRef} tabIndex={-1}>
              <Alert
                tone="error"
                title={MADE_FOR_YOU_ERROR_MESSAGE}
                action={{ label: "Try again", onClick: onBuild }}
              />
            </div>
          ) : null}

          {status === "quota-exhausted" ? <Alert tone="warn" title="Lesson limit reached" /> : null}
          {status === "offline" ? <Alert tone="warn" title="You are offline" /> : null}

          {submitReason ? <p id={REASON_ID}>{submitReason}</p> : null}

          {status === "empty" ? null : status === "populated" && stepper.active ? (
            <Stack direction="row" gap="sm" justify="end" wrap>
              <Button variant="ghost" onClick={stepper.back} disabled={stepper.isFirst}>
                Back
              </Button>
              {stepper.isLast ? (
                <Button variant="primary" onClick={stepper.done}>
                  Done
                </Button>
              ) : (
                <Button variant="secondary" onClick={stepper.next}>
                  Next
                </Button>
              )}
            </Stack>
          ) : status === "populated" ? (
            <Stack direction="row" gap="sm" justify="end" wrap>
              <Button
                variant="ghost"
                onClick={onBuild}
                disabled={submitDisabled}
                aria-describedby={submitReason ? REASON_ID : undefined}
              >
                Build a new one
              </Button>
              {items.length > 0 ? (
                <Button variant="primary" onClick={stepper.start}>
                  Start lesson
                </Button>
              ) : null}
            </Stack>
          ) : (
            <Stack direction="row" justify="end">
              <Button
                variant="primary"
                loading={status === "loading"}
                disabled={submitDisabled}
                onClick={onBuild}
                aria-describedby={submitReason ? REASON_ID : undefined}
              >
                Build my lesson
              </Button>
            </Stack>
          )}
        </Stack>
      </Box>
    </Stack>
  );
}
