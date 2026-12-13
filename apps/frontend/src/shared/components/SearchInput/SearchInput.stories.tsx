/**
 * SearchInput stories — the visible label is required (a magnifier glyph is not
 * a name), and the empty form is the resting state of a filter.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchInput } from "shared/components";

const meta: Meta<typeof SearchInput> = {
  title: "Shared/SearchInput",
  component: SearchInput,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SearchInput>;

export const Default: Story = { args: { label: "Search lessons", defaultValue: "radicals" } };

export const Empty: Story = {
  name: "Empty — no query",
  args: { label: "Search lessons", defaultValue: "" },
};
