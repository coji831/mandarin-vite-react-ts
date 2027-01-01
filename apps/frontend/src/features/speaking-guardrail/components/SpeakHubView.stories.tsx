/**
 * SpeakHubView stories — props-based (Epic 56 / Story 56-4), one per design-note state of the hub.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { SpeakHubView, type SpeakHubViewProps } from "./SpeakHubView";

const noop = () => {};

const meta: Meta<SpeakHubViewProps> = {
  title: "Features/SpeakingGuardrail/SpeakHubView",
  component: SpeakHubView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    view: "ready",
    isGuest: false,
    weekMinutes: 20,
    targetMinutes: 60,
    prompt: { title: "Meet the family", minutes: 5 },
    savedMinutes: null,
    onLogTime: noop,
    onOpenTutors: noop,
    onRetry: noop,
  },
};

export default meta;
type Story = StoryObj<typeof SpeakHubView>;

export const SignedIn: Story = {};
export const Saved: Story = { args: { weekMinutes: 25, savedMinutes: 5 } };
export const GuestEmpty: Story = { args: { isGuest: true, weekMinutes: null } };
export const GuestWithMinutes: Story = { args: { isGuest: true, weekMinutes: 10 } };
export const Loading: Story = { args: { view: "loading" } };
export const LoadError: Story = { args: { view: "error" } };
export const Offline: Story = { args: { view: "offline" } };
