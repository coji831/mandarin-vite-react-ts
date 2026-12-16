/**
 * Input stories — the three states the app renders: resting, failed validation
 * (`invalid`, the danger edge), and disabled.
 *
 * The field owns its value unless you pass one; `onChange` receives the event
 * here, unlike Textarea which receives the next value.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "@coji831/spine-react";

const meta: Meta<typeof Input> = {
  title: "Shared/Input",
  component: Input,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { invalid: { control: "boolean" }, disabled: { control: "boolean" } },
  args: { "aria-label": "Example field", placeholder: "Type something" },
};

export default meta;
type Story = StoryObj<typeof Input>;

export const Default: Story = {};

export const Error: Story = {
  name: "Error — failed validation",
  args: { invalid: true, defaultValue: "not an answer", "aria-label": "Example field, invalid" },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "read only", "aria-label": "Example field, disabled" },
};
