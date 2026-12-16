/**
 * Switch stories — the labelled switch. `onChange` receives the next boolean,
 * not the event. The label is the accessible name; there is no icon-only form.
 * The folder keeps the old `ToggleSwitch` name; the component is spine's `Switch`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Switch } from "@coji831/spine-react";

const meta: Meta<typeof Switch> = {
  title: "Shared/ToggleSwitch",
  component: Switch,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { checked: { control: "boolean" }, disabled: { control: "boolean" } },
};

export default meta;
type Story = StoryObj<typeof Switch>;

export const Default: Story = { args: { label: "Daily reminders", checked: true } };

export const Off: Story = { args: { label: "Daily reminders", checked: false } };

export const Disabled: Story = {
  args: { label: "Daily reminders", checked: true, disabled: true },
};
