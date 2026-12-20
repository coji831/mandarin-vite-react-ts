/**
 * @file components/GapQueue/GapQueue.tsx
 * @description The gap queue list (Epic 41 / Story 41-8 AC7): one row per queued bridge item with
 * its tier label, unlock status text, a Tier 2 unlock badge on locked Tier 2 rows (no lock icon),
 * and a "Mark complete" Button per row. The Daily Bridge Cap tooltip sits in the header.
 *
 * Presentational only: every value and handler arrives as props from `useBridgeQueue`. Guest
 * renders null. Loading is a Skeleton at final height; an empty queue renders the Empty state; a
 * failed read renders an Alert with the stated reason and a retry action.
 */
import { Alert, Badge, Box, Empty, Skeleton, Tooltip } from "@coji831/spine-react";
import { Button } from "shared/components";
import {
  DAILY_BRIDGE_CAP_LABEL,
  DAILY_BRIDGE_CAP_TOOLTIP,
  QUEUE_COMPLETE_ACTION_LABEL,
  QUEUE_COMPLETE_FAILED_TEXT,
  QUEUE_EMPTY_DESCRIPTION,
  QUEUE_EMPTY_TITLE,
  QUEUE_ERROR_REASON,
  QUEUE_ERROR_TITLE,
  QUEUE_HEADING,
  QUEUE_LOADING_LABEL,
  QUEUE_LOCKED_ROW_TEXT,
  QUEUE_RETRY_LABEL,
  QUEUE_SECTION_LABEL,
  TIER_2_UNLOCK_BADGE,
  TIER_LABELS,
  UNLOCK_STATUS_LABELS,
} from "../../constants";
import type { QueueRow, UseBridgeQueueResult } from "../../hooks";

/** Final-height placeholder for the queue card so the loading layout does not shift (no CLS). */
const LOADING_HEIGHT = "calc(var(--space-2xl) * 3)";

export interface GapQueueProps {
  status: UseBridgeQueueResult["status"];
  rows: readonly QueueRow[];
  dailyBridgeCap: number | null;
  reason: string | null;
  retry: () => void;
  complete: (bridgeItemId: string) => void;
}

export function GapQueue({ status, rows, dailyBridgeCap, reason, retry, complete }: GapQueueProps) {
  if (status === "guest") return null;

  if (status === "loading") {
    return (
      <div aria-label={QUEUE_LOADING_LABEL} aria-busy="true">
        <Skeleton variant="card" height={LOADING_HEIGHT} />
      </div>
    );
  }

  if (status === "error") {
    return (
      <Alert
        tone="warn"
        title={QUEUE_ERROR_TITLE}
        action={{ label: QUEUE_RETRY_LABEL, onClick: retry }}
      >
        {reason ?? QUEUE_ERROR_REASON}
      </Alert>
    );
  }

  return (
    <section aria-label={QUEUE_SECTION_LABEL}>
      {dailyBridgeCap !== null && (
        <p>
          <Tooltip content={DAILY_BRIDGE_CAP_TOOLTIP}>
            <span tabIndex={0}>{DAILY_BRIDGE_CAP_LABEL}</span>
          </Tooltip>
          {`: ${dailyBridgeCap} new bridge items per day.`}
        </p>
      )}
      {rows.length === 0 ? (
        <Empty title={QUEUE_EMPTY_TITLE} description={QUEUE_EMPTY_DESCRIPTION} />
      ) : (
        <Box variant="card" padding="md">
          <h3>{QUEUE_HEADING}</h3>
          <ul>
            {rows.map((row) => (
              <GapQueueRow key={row.item.bridgeItemId} row={row} onComplete={complete} />
            ))}
          </ul>
        </Box>
      )}
    </section>
  );
}

interface GapQueueRowProps {
  row: QueueRow;
  onComplete: (bridgeItemId: string) => void;
}

/** One queue row: tier, unlock status text, Tier 2 badge when locked, and the complete action. */
function GapQueueRow({ row, onComplete }: GapQueueRowProps) {
  const { item, isLocked, completeStatus } = row;
  const showUnlockBadge = item.tier === "tier_2_handwriting" && isLocked;
  const unlockLabel = isLocked
    ? UNLOCK_STATUS_LABELS.locked_pending_recognition
    : UNLOCK_STATUS_LABELS[item.unlockStatus];
  const completed = completeStatus === "completed" || item.unlockStatus === "completed";

  return (
    <li>
      <span>{TIER_LABELS[item.tier]}</span> <span>{unlockLabel}</span>
      {showUnlockBadge && <Badge variant="accent">{TIER_2_UNLOCK_BADGE}</Badge>}
      {completeStatus === "locked" && <span>{QUEUE_LOCKED_ROW_TEXT}</span>}
      {completeStatus === "failed" && <span>{QUEUE_COMPLETE_FAILED_TEXT}</span>}
      {!completed && (
        <Button
          variant="ghost"
          disabled={completeStatus === "submitting"}
          onClick={() => onComplete(item.bridgeItemId)}
        >
          {QUEUE_COMPLETE_ACTION_LABEL}
        </Button>
      )}
    </li>
  );
}
