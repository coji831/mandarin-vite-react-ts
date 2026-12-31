/**
 * QuickTestResultView stories — the quick test result states (Epic 55 / Story 55-14). States: result, zero marked
 * (edge), guest (sign-in prompt).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { QuickTestResultView } from "./QuickTestResultView";

const meta: Meta<typeof QuickTestResultView> = {
  title: "Features/QuickTest/QuickTestResultView",
  component: QuickTestResultView,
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
    isAuthenticated: true,
    result: {
      submitId: "s1",
      total: 10,
      markedWordIds: ["w1", "w2", "w3", "w4", "w5", "w6", "w7"],
    },
    onBackToHsk: () => undefined,
    onSignIn: () => undefined,
  },
};

export default meta;
type Story = StoryObj<typeof QuickTestResultView>;

export const Result: Story = {};
export const ZeroMarked: Story = {
  args: { result: { submitId: "s2", total: 10, markedWordIds: [] } },
};
export const Guest: Story = { args: { isAuthenticated: false, result: null } };
