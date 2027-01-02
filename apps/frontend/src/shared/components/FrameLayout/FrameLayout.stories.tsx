/**
 * FrameLayout stories — the layout pieces the wireframes repeat (added by Epic 56 / Story 56-5).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../Button/Button";
import { ButtonRow, CentredWords, PickRow, TitleWithBack } from "./FrameLayout";

const noop = () => {};

const meta: Meta = {
  title: "Shared/FrameLayout",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => (
    <TitleWithBack backLabel="Close" onBack={noop}>
      <h1 className="font-2xl fw-600 m-0">Meet the family</h1>
    </TitleWithBack>
  ),
};

export const Row: Story = {
  render: () => (
    <ButtonRow>
      <Button variant="secondary">Again</Button>
      <Button variant="secondary">Good</Button>
    </ButtonRow>
  ),
};

export const Words: Story = {
  render: () => (
    <CentredWords lang="zh-Hans" className="font-4xl">
      叔叔阿姨好！
    </CentredWords>
  ),
};

export const Picks: Story = {
  render: () => (
    <PickRow
      name="level"
      label="Level"
      columns={2}
      value="1"
      options={[
        { value: "1", label: "HSK 1" },
        { value: "2", label: "HSK 2" },
      ]}
      onChange={noop}
    />
  ),
};
