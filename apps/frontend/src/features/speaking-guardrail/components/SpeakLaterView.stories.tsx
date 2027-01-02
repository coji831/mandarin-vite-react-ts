/**
 * SpeakLaterView stories (Epic 56 / Story 56-5): the one state of the `speak-later` frame.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { SpeakLaterView } from "./SpeakLaterView";

const meta: Meta<typeof SpeakLaterView> = {
  title: "Features/SpeakingGuardrail/SpeakLaterView",
  component: SpeakLaterView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="flex-col gap-sm">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SpeakLaterView>;

export const Default: Story = {};
