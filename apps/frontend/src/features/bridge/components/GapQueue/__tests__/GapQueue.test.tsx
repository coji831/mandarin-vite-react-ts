/**
 * @file components/GapQueue/__tests__/GapQueue.test.tsx
 * @description Component tests for the gap queue list (Epic 41 / Story 41-8 AC7): rows with tier and
 * unlock text, the Tier 2 badge on locked rows only, the complete action, the 409 locked text, the
 * Daily Bridge Cap tooltip, and the guest, empty, loading and error states.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  QUEUE_ERROR_REASON,
  QUEUE_EMPTY_TITLE,
  QUEUE_LOCKED_ROW_TEXT,
  TIER_2_UNLOCK_BADGE,
  TIER_LABELS,
} from "../../../constants";
import type { QueueRow } from "../../../hooks";
import { GapQueue, type GapQueueProps } from "../GapQueue";

const TIER_1_ROW: QueueRow = {
  item: {
    bridgeItemId: "b-1",
    tier: "tier_1_recognition",
    unlockStatus: "active",
    languageItemId: "li-1",
    grammarPatternId: null,
    scheduledDayOffset: 0,
  },
  isLocked: false,
  completeStatus: "idle",
};

const TIER_2_LOCKED_ROW: QueueRow = {
  item: {
    bridgeItemId: "b-2",
    tier: "tier_2_handwriting",
    unlockStatus: "locked_pending_recognition",
    languageItemId: "li-2",
    grammarPatternId: null,
    scheduledDayOffset: 1,
  },
  isLocked: true,
  completeStatus: "idle",
};

function props(overrides: Partial<GapQueueProps> = {}): GapQueueProps {
  return {
    status: "ready",
    rows: [TIER_1_ROW, TIER_2_LOCKED_ROW],
    dailyBridgeCap: 10,
    reason: null,
    retry: vi.fn(),
    complete: vi.fn(),
    ...overrides,
  };
}

describe("GapQueue", () => {
  it("renders nothing for a guest", () => {
    const { container } = render(<GapQueue {...props({ status: "guest", rows: [] })} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders a busy loading region while the queue loads", () => {
    const { container } = render(<GapQueue {...props({ status: "loading", rows: [] })} />);

    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("renders the stated reason in an Alert with a retry action on error", async () => {
    const retry = vi.fn();
    render(<GapQueue {...props({ status: "error", rows: [], retry })} />);

    expect(screen.getByText(QUEUE_ERROR_REASON)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try loading again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("renders the Empty state for an empty queue", () => {
    render(<GapQueue {...props({ rows: [] })} />);

    expect(screen.getByText(QUEUE_EMPTY_TITLE)).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("renders one row per item with its tier label and unlock status text", () => {
    render(<GapQueue {...props()} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(screen.getByText(TIER_LABELS.tier_1_recognition)).toBeVisible();
    expect(screen.getByText(TIER_LABELS.tier_2_handwriting)).toBeVisible();
    expect(screen.getByText("Ready")).toBeVisible();
    expect(screen.getAllByText("Locked").length).toBeGreaterThan(0);
  });

  it("shows the Unlocks-after badge only on the locked Tier 2 row", () => {
    render(<GapQueue {...props()} />);

    expect(screen.getAllByText(TIER_2_UNLOCK_BADGE)).toHaveLength(1);
    const tier2Row = screen.getByText(TIER_LABELS.tier_2_handwriting).closest("li");
    expect(tier2Row).toHaveTextContent(TIER_2_UNLOCK_BADGE);
    const tier1Row = screen.getByText(TIER_LABELS.tier_1_recognition).closest("li");
    expect(tier1Row).not.toHaveTextContent(TIER_2_UNLOCK_BADGE);
  });

  it("shows the Daily Bridge Cap tooltip copy with the queue cap", async () => {
    render(<GapQueue {...props({ dailyBridgeCap: 10 })} />);

    expect(screen.getByText("Daily Bridge Cap")).toBeVisible();
    expect(screen.getByText(/10 new bridge items per day/)).toBeVisible();
  });

  it("calls complete with the row id when Mark complete is pressed", async () => {
    const complete = vi.fn();
    render(<GapQueue {...props({ complete })} />);

    const buttons = screen.getAllByRole("button", { name: "Mark complete" });
    await userEvent.click(buttons[0]);

    expect(complete).toHaveBeenCalledWith("b-1");
  });

  it("shows a completed row as text, with no complete button", () => {
    const completed: QueueRow = {
      ...TIER_1_ROW,
      item: { ...TIER_1_ROW.item, unlockStatus: "completed" },
      completeStatus: "completed",
    };
    render(<GapQueue {...props({ rows: [completed] })} />);

    expect(screen.getByText("Completed")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Mark complete" })).toBeNull();
  });

  it("shows the locked row state as text after a 409 BRIDGE_TIER_LOCKED", () => {
    const locked: QueueRow = { ...TIER_2_LOCKED_ROW, completeStatus: "locked" };
    render(<GapQueue {...props({ rows: [locked] })} />);

    expect(screen.getByText(QUEUE_LOCKED_ROW_TEXT)).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a failure message on the row when completion fails for another reason", () => {
    const failed: QueueRow = { ...TIER_1_ROW, completeStatus: "failed" };
    render(<GapQueue {...props({ rows: [failed] })} />);

    expect(screen.getByText("We could not mark this item complete. Try again.")).toBeVisible();
  });

  it("disables the row action while its completion is in flight", () => {
    const submitting: QueueRow = { ...TIER_1_ROW, completeStatus: "submitting" };
    render(<GapQueue {...props({ rows: [submitting] })} />);

    expect(screen.getByRole("button", { name: "Mark complete" })).toBeDisabled();
  });
});
