/**
 * PivotReadiness stories — props-based state surface (Epic 40 / Story 40-7).
 *
 * The story renders the presentational `PivotReadinessView` with literal props: no
 * hooks, no auth, no API. States: default (measured sentence), loading, error (no status
 * known), empty (null ratio, never 0%), and edge (the last known status with a neutral
 * refresh-failed notice, or the offline notice when the browser is offline).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PivotReadinessView } from "./PivotReadinessView";

const noop = () => {};

const SENTENCE =
  "Readiness: Pinyin reveals on 25% of tokens opened and 2 homophone clusters in the last 7 days. Diagnostic only; it does not affect your pivot.";

const meta: Meta<typeof PivotReadinessView> = {
  title: "Features/Readers/PivotReadiness",
  component: PivotReadinessView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof PivotReadinessView>;

export const Default: Story = {
  name: "Default — measured sentence",
  args: {
    state: "ready",
    sentence: SENTENCE,
    notice: null,
    onRetry: noop,
  },
};

export const Loading: Story = {
  args: {
    state: "loading",
  },
};

export const ErrorState: Story = {
  name: "Error — no status known",
  args: {
    state: "unavailable",
    onRetry: noop,
  },
};

export const EmptyState: Story = {
  name: "Empty — no ratio yet",
  args: {
    state: "ready",
    sentence: null,
    notice: null,
    onRetry: noop,
  },
};

export const Edge: Story = {
  name: "Edge — no ratio, refresh failed",
  args: {
    state: "ready",
    sentence: null,
    notice: "refresh-failed",
    onRetry: noop,
  },
};

export const RefreshFailed: Story = {
  name: "Edge — refresh failed, last known shown",
  args: {
    state: "ready",
    sentence: SENTENCE,
    notice: "refresh-failed",
    onRetry: noop,
  },
};

export const Offline: Story = {
  name: "Edge — browser offline, last known shown",
  args: {
    state: "ready",
    sentence: SENTENCE,
    notice: "offline",
    onRetry: noop,
  },
};
