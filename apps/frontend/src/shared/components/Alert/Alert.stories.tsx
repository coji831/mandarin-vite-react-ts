/**
 * Alert stories — all five spine tones (Story 33-7, UIUX D-6).
 *
 * The folder holds the story only: `Alert` is spine's export, imported
 * directly from `@coji831/spine-react`. Non-interactive catalog — no `action`,
 * no `onDismiss` (the consent surface uses the title + body contract only).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Alert } from "@coji831/spine-react";

const TONES = ["neutral", "info", "success", "warn", "error"] as const;

const EXAMPLES = [
  {
    tone: "neutral",
    title: "Session saved",
    body: "Your progress is saved on this device.",
  },
  {
    tone: "info",
    title: "New review cards added",
    body: "Five cards are ready for your next review session.",
  },
  {
    tone: "success",
    title: "Practice complete",
    body: "You finished all ten items in this set.",
  },
  {
    tone: "warn",
    title: "Session will expire soon",
    body: "Save your practice before the timer runs out.",
  },
  {
    tone: "error",
    title: "Could not save progress",
    body: "Check your connection and try again.",
  },
] as const;

const meta: Meta<typeof Alert> = {
  title: "Shared/Alert",
  component: Alert,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    tone: { control: "select", options: TONES },
  },
};

export default meta;
type Story = StoryObj<typeof Alert>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div className="flex-col gap-md">
      {EXAMPLES.map(({ tone, title, body }) => (
        <Alert key={tone} tone={tone} title={title}>
          {body}
        </Alert>
      ))}
    </div>
  ),
};
