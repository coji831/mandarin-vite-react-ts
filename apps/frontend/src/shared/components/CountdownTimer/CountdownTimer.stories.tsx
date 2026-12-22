/**
 * CountdownTimer stories — the props-driven countdown (Epic 46 / Story 46-7).
 * States: default (running), edge (warning, danger), error (expired). Urgency is carried by a state word, not colour alone.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CountdownTimer } from "./CountdownTimer";

const meta: Meta<typeof CountdownTimer> = {
  title: "Shared/CountdownTimer",
  component: CountdownTimer,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  args: { seconds: 600 },
};

export default meta;
type Story = StoryObj<typeof CountdownTimer>;

export const Default: Story = {};
export const Warning: Story = { args: { seconds: 25 } };
export const Edge: Story = { args: { seconds: 8 } };
export const Error: Story = { args: { seconds: 0 } };
