/**
 * ToggleSwitch stories — the labelled switch. `onChange` receives the next
 * boolean, not the event. The label is the accessible name; there is no
 * icon-only form.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ToggleSwitch } from "shared/components";

const meta: Meta<typeof ToggleSwitch> = {
  title: "Shared/ToggleSwitch",
  component: ToggleSwitch,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { checked: { control: "boolean" }, disabled: { control: "boolean" } },
};

export default meta;
type Story = StoryObj<typeof ToggleSwitch>;

export const Default: Story = { args: { label: "Daily reminders", checked: true } };

export const Off: Story = { args: { label: "Daily reminders", checked: false } };

export const Disabled: Story = {
  args: { label: "Daily reminders", checked: true, disabled: true },
};
