/**
 * TelemetryReportView stories — the reports body states (Epic 47 / Story 47-10).
 * States: populated, empty, loading, error, offline. A component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EMPTY_REPORT, FULL_REPORT } from "../__fixtures__/telemetryFixtures";
import { TelemetryReportView } from "./TelemetryReportView";

const meta: Meta<typeof TelemetryReportView> = {
  title: "Features/Telemetry/TelemetryReportView",
  component: TelemetryReportView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    report: FULL_REPORT,
    status: "ready",
    offline: false,
    isAdmin: true,
    onRetry: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof TelemetryReportView>;

export const Populated: Story = {};
export const Empty: Story = { args: { report: EMPTY_REPORT } };
export const Loading: Story = { args: { report: null, status: "loading" } };
export const ErrorState: Story = { args: { report: null, status: "error" } };
export const Offline: Story = { args: { report: null, status: "loading", offline: true } };
