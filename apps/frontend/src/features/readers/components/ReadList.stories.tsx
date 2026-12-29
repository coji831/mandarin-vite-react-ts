/**
 * @file ReadList.stories.tsx
 * @description Storybook states for the read list (Epic 54 / Story 54-2): the signed-in and
 * guest lists, loading, error, and the empty level. Props only; the page wires the data.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReadList } from "./ReadList";
import type { PassageSummary } from "../types/api";

const PASSAGES: PassageSummary[] = [
  { id: "p_1", title: "At the tea shop", hskLevel: 1, knownShare: 0.96, completed: false },
  { id: "p_2", title: "A weekend plan", hskLevel: 1, knownShare: 0.88, completed: false },
  { id: "p_3", title: "Lost umbrella", hskLevel: 1, knownShare: 0.7, completed: true },
];

const meta: Meta<typeof ReadList> = {
  title: "Readers/ReadList",
  component: ReadList,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  args: {
    level: 1,
    onLevelChange: () => {},
    passages: PASSAGES,
    isGuest: false,
    isLoading: false,
    hasError: false,
    isEmpty: false,
    isOffline: false,
    onRetry: () => {},
    onOpen: () => {},
    onOpenTyping: () => {},
    onShowEasierLevel: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof ReadList>;

export const SignedIn: Story = {};

export const Guest: Story = {
  args: { isGuest: true },
};

export const Loading: Story = {
  args: { isLoading: true, passages: [] },
};

export const Error: Story = {
  args: { hasError: true, passages: [] },
};

export const ErrorOffline: Story = {
  args: { hasError: true, isOffline: true, passages: [] },
};

export const EmptyLevel: Story = {
  args: { level: 3, passages: [], isEmpty: true },
};
