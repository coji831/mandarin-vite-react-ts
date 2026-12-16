/**
 * Textarea stories — resting and disabled. Unlike Input, `onChange` receives the
 * next value rather than the event.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Textarea } from "@coji831/spine-react";

const meta: Meta<typeof Textarea> = {
  title: "Shared/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Textarea>;

export const Default: Story = {
  args: { placeholder: "Write your mnemonic…", rows: 4, "aria-label": "Mnemonic" },
};

export const Disabled: Story = {
  args: {
    defaultValue: "Locked while the answer is checked",
    disabled: true,
    rows: 4,
    "aria-label": "Mnemonic, disabled",
  },
};
