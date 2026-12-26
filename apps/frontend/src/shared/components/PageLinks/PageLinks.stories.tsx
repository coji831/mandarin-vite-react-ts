import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { expect, within } from "storybook/test";
import { PageLinks } from "./PageLinks";

const meta = {
  title: "Shared/PageLinks",
  component: PageLinks,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof PageLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: "Library sections",
    links: [
      { label: "Radicals", to: "/library/radicals" },
      { label: "Grammar", to: "/library/grammar" },
      { label: "Idioms", to: "/library/idioms" },
    ],
  },
};

export const Edge: Story = {
  args: {
    label: "More practice",
    links: [
      { label: "Writing practice", to: "/write" },
      { label: "Quiz", to: "/test/quiz" },
      { label: "Switch your study path", to: "/hsk/bridge" },
    ],
  },
  globals: { viewport: { value: "mobile1" } },
  // Measured in the browser: every link is a 44px target both ways.
  play: async ({ canvasElement }) => {
    for (const link of within(canvasElement).getAllByRole("link")) {
      const { width, height } = link.getBoundingClientRect();
      await expect(height).toBeGreaterThanOrEqual(44);
      await expect(width).toBeGreaterThanOrEqual(44);
    }
  },
};
