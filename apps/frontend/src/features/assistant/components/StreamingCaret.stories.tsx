/**
 * StreamingCaret stories — the caret after a streaming turn (Epic 43 / 43-08).
 * States: default (blinking) and reduced motion (static). The reduced-motion story forces the static
 * caret through its staticMode prop; the CSS media query is the same rule for real users.
 * This is a component story, not a page story.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { StreamingCaret } from "./StreamingCaret";

const meta: Meta<typeof StreamingCaret> = {
  title: "Features/Assistant/StreamingCaret",
  component: StreamingCaret,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof StreamingCaret>;

export const Default: Story = {};

export const ReducedMotion: Story = { args: { staticMode: true } };
