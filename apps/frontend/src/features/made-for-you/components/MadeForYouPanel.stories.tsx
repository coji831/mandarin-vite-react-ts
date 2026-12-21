/**
 * MadeForYouPanel stories — the Made-for-You panel states (Epic 44 / Story 44-07).
 * States: default, loading, populated, empty, error, guest, quota exhausted, offline, disabled submit.
 * This is a component story, not a page story: the page (/learn/made-for-you) has no story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { GeneratedItem } from "@mandarin/shared-types";
import { MadeForYouPanel } from "./MadeForYouPanel";

const LESSON: GeneratedItem[] = [
  { kind: "word", contentId: "w-1", text: "学习 (xuéxí) to study" },
  { kind: "grammar", contentId: "g-1", text: "把 + object + verb" },
];

const meta: Meta<typeof MadeForYouPanel> = {
  title: "Features/MadeForYou/MadeForYouPanel",
  component: MadeForYouPanel,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    status: "idle",
    items: [],
    guestNotice: null,
    submitDisabled: false,
    submitReason: null,
    onBuild: () => undefined,
    onStudy: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof MadeForYouPanel>;

export const Default: Story = {};
export const Loading: Story = { args: { status: "loading", submitDisabled: true } };
export const Populated: Story = { args: { status: "populated", items: LESSON } };
export const PopulatedSingleItem: Story = { args: { status: "populated", items: [LESSON[0]] } };
export const Empty: Story = { args: { status: "empty" } };
export const ErrorState: Story = { args: { status: "error" } };
export const Guest: Story = { args: { guestNotice: "Guest lessons left: 2." } };
export const GuestExhausted: Story = {
  args: {
    guestNotice: "Guest lessons left: 0.",
    submitDisabled: true,
    submitReason: "No guest lessons left. Sign in for more.",
  },
};
export const QuotaExhausted: Story = {
  args: {
    status: "quota-exhausted",
    submitDisabled: true,
    submitReason: "Lessons are used up for now. Resets at the time the server gives.",
  },
};
export const Offline: Story = {
  args: {
    status: "offline",
    submitDisabled: true,
    submitReason: "You are offline. Reconnect to build a lesson.",
  },
};
