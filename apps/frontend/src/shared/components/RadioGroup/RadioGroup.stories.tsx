/**
 * RadioGroup stories — the group carries the accessible name and the
 * `radiogroup` role, so the legend and the group are one thing, not a label
 * pointing at nothing.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RadioGroup, type RadioOption } from "@coji831/spine-react";

const OPTIONS: RadioOption[] = [
  { value: "mnemonic", label: "Show a mnemonic" },
  { value: "stroke", label: "Show stroke order" },
  { value: "none", label: "Hide hints", disabled: true },
];

const meta: Meta<typeof RadioGroup> = {
  title: "Shared/RadioGroup",
  component: RadioGroup,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { layout: { control: "select", options: ["horizontal", "vertical"] } },
};

export default meta;
type Story = StoryObj<typeof RadioGroup>;

export const Default: Story = {
  args: {
    name: "hint-mode",
    label: "Hints",
    options: OPTIONS,
    defaultValue: "mnemonic",
    layout: "vertical",
  },
};

export const Disabled: Story = {
  args: {
    name: "hint-mode-disabled",
    label: "Hints",
    options: OPTIONS,
    defaultValue: "stroke",
    disabled: true,
    layout: "vertical",
  },
};
