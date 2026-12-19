/**
 * SpeakingGauge stories — props-based state surface (Epic 37 Story 37-5).
 * States: default, loading, empty, error, over-target (capped bar, true number).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SpeakingGauge, type SpeakingGaugeProps } from "./SpeakingGauge";

const noop = () => {};

const meta: Meta<SpeakingGaugeProps> = {
  title: "Features/SpeakingGuardrail/SpeakingGauge",
  component: SpeakingGauge,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    weekMinutes: 45,
    targetMinutes: 120,
    paceMinutes: 60,
    onRetry: noop,
    onStartPrompt: noop,
  },
};

export default meta;
type Story = StoryObj<SpeakingGaugeProps>;

export const Default: Story = {};

export const Loading: Story = { args: { isLoading: true } };

export const Empty: Story = { name: "Empty — 0 / 120", args: { weekMinutes: 0 } };

export const Error: Story = {
  name: "Error — load failed",
  args: { weekMinutes: 0, hasError: true },
};

export const OverTarget: Story = { name: "Edge — over target", args: { weekMinutes: 150 } };
