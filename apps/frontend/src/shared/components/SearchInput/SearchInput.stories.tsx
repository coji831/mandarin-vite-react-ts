/**
 * SearchField stories — the visible label is required (a magnifier glyph is not
 * a name), and the empty form is the resting state of a filter. The folder keeps
 * the old `SearchInput` name; the component is spine's `SearchField`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchField } from "@coji831/spine-react";

const meta: Meta<typeof SearchField> = {
  title: "Shared/SearchInput",
  component: SearchField,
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
type Story = StoryObj<typeof SearchField>;

export const Default: Story = { args: { label: "Search lessons", defaultValue: "radicals" } };

export const Empty: Story = {
  name: "Empty — no query",
  args: { label: "Search lessons", defaultValue: "" },
};
