/**
 * Progress stories — determinate, the empty form, and the indeterminate form
 * (`value` null, where the amount is not known).
 *
 * The folder keeps the old `ProgressBar` name; the component is spine's `Progress`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Progress } from "@coji831/spine-react";

const meta: Meta<typeof Progress> = {
  title: "Shared/ProgressBar",
  component: Progress,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: { value: { control: { type: "range", min: 0, max: 100 } } },
};

export default meta;
type Story = StoryObj<typeof Progress>;

export const Default: Story = { args: { value: 62, label: "Lesson progress" } };

export const Empty: Story = {
  name: "Empty — nothing completed",
  args: { value: 0, label: "Lesson progress" },
};

export const Indeterminate: Story = { args: { value: null, label: "Loading progress" } };
