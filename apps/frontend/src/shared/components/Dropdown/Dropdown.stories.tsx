/**
 * Dropdown stories — the app's generic select, which keeps a `null` option
 * ("All levels") that spine's own select does not model. `onChange` receives
 * the value, not the event.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dropdown } from "shared/components";
import { useDropdownDemo } from "shared/hooks";

type Level = "hsk1" | "hsk2" | "hsk3";

const OPTIONS: { value: Level; label: string; disabled?: boolean }[] = [
  { value: "hsk1", label: "HSK 1" },
  { value: "hsk2", label: "HSK 2" },
  { value: "hsk3", label: "HSK 3 (locked)", disabled: true },
];

const meta: Meta<typeof Dropdown<Level>> = {
  title: "Shared/Dropdown",
  component: Dropdown,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof Dropdown<Level>>;

function Controlled() {
  const { value, setValue } = useDropdownDemo<Level>("hsk1");
  return (
    <div style={{ width: 260 }}>
      <Dropdown
        label="Level"
        value={value}
        options={[{ value: null, label: "All levels" }, ...OPTIONS]}
        onChange={setValue}
      />
    </div>
  );
}

export const Default: Story = { render: () => <Controlled /> };

export const Edge: Story = {
  name: "Edge — disabled option and no selection",
  render: () => (
    <div style={{ width: 260 }}>
      <Dropdown
        label="Level"
        value={null}
        options={OPTIONS}
        onChange={() => {}}
        placeholder="Choose a level"
      />
    </div>
  ),
};
