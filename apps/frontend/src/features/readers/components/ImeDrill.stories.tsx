/**
 * ImeDrill stories — props-based state surface (Epic 40 / Story 40-7).
 *
 * The story renders the presentational `ImeDrillView` with literal props: no hooks,
 * no services, no API. The container (`ImeDrill`) is covered by its RTL suite. States:
 * default (ready), loading, error, empty, and edge (a locked correct pick, a wrong pick).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImeDrillView, type ImeDrillViewProps } from "./ImeDrillView";

const noop = () => {};

const READY: ImeDrillViewProps = {
  state: "ready",
  prompt: "shì",
  options: ["是", "事", "市"],
  selected: null,
  select: noop,
  check: async () => {},
  checking: false,
  outcome: "idle",
  retry: noop,
};

const meta: Meta<typeof ImeDrillView> = {
  title: "Features/Readers/ImeDrill",
  component: ImeDrillView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof ImeDrillView>;

export const Default: Story = {
  name: "Default — candidates ready",
  args: READY,
};

export const Loading: Story = {
  args: {
    ...READY,
    state: "loading",
    prompt: null,
    options: [],
  },
};

export const ErrorState: Story = {
  name: "Error — candidates failed to load",
  args: {
    ...READY,
    state: "error",
    prompt: null,
    options: [],
  },
};

export const EmptyState: Story = {
  name: "Empty — no shared Pinyin",
  args: {
    ...READY,
    state: "empty",
    prompt: null,
    options: [],
  },
};

export const Edge: Story = {
  name: "Edge — prompt with no candidates",
  args: {
    ...READY,
    prompt: "shì",
    options: [],
  },
};

export const WrongPick: Story = {
  name: "Edge — wrong pick, retry allowed",
  args: {
    ...READY,
    selected: "事",
    outcome: "wrong",
  },
};

export const CorrectPick: Story = {
  name: "Edge — correct pick, drill locked",
  args: {
    ...READY,
    selected: "是",
    outcome: "correct",
  },
};
