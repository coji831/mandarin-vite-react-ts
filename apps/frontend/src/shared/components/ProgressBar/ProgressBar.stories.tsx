/**
 * ProgressBar stories — determinate, the empty form, and the indeterminate form
 * (`value` null, where the amount is not known).
 *
 * Named imports keep the consumer's vocabulary: the app says `ProgressBar`,
 * spine ships `Progress`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProgressBar } from "shared/components";

const meta: Meta<typeof ProgressBar> = {
  title: "Shared/ProgressBar",
  component: ProgressBar,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: { value: { control: { type: "range", min: 0, max: 100 } } },
};

export default meta;
type Story = StoryObj<typeof ProgressBar>;

export const Default: Story = { args: { value: 62, label: "Lesson progress" } };

export const Empty: Story = {
  name: "Empty — nothing completed",
  args: { value: 0, label: "Lesson progress" },
};

export const Indeterminate: Story = { args: { value: null, label: "Loading progress" } };
