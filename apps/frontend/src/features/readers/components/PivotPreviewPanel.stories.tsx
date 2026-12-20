/**
 * PivotPreviewPanel stories — props-based state surface (Epic 40 / Story 40-6).
 *
 * The panel is already presentational: the stories pass literal props. States: default
 * (the one-time preview), loading (confirm in flight), error (status load failed), and
 * the acknowledge-error state (the status loaded, the confirm POST failed).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PivotPreviewPanel } from "./PivotPreviewPanel";

const noop = () => {};

const meta: Meta<typeof PivotPreviewPanel> = {
  title: "Features/Readers/PivotPreviewPanel",
  component: PivotPreviewPanel,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof PivotPreviewPanel>;

export const Default: Story = {
  name: "Default — preview offered",
  args: {
    state: "preview",
    confirming: false,
    onConfirm: noop,
    onDismiss: noop,
  },
};

export const Loading: Story = {
  name: "Loading — confirm in flight",
  args: {
    state: "preview",
    confirming: true,
    onConfirm: noop,
    onDismiss: noop,
  },
};

export const ErrorState: Story = {
  name: "Error — status failed to load",
  args: {
    state: "error",
    onRetry: noop,
  },
};

export const AcknowledgeError: Story = {
  name: "Edge — confirm failed, retry",
  args: {
    state: "acknowledge-error",
    onRetry: noop,
  },
};
