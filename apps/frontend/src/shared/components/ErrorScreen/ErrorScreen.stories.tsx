import type { Meta, StoryObj } from "@storybook/react-vite";
import { ErrorScreen } from "./ErrorScreen";

const meta: Meta<typeof ErrorScreen> = {
  title: "Shared/ErrorScreen",
  component: ErrorScreen,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  argTypes: {
    error: { control: "text" },
    onRetry: { action: "retried" },
    title: { control: "text" },
    headingLevel: { control: "select", options: ["h1", "h2"] },
    retryLabel: { control: "text" },
  },
};

export default meta;
type Story = StoryObj<typeof ErrorScreen>;

export const Error: Story = {
  args: {
    error: "Something went wrong. Please try again.",
  },
};

export const NetworkError: Story = {
  args: {
    error: "Failed to connect to the server. Check your connection.",
  },
};

export const CustomTitle: Story = {
  args: {
    title: "Failed to Load Quiz",
    error: "Unable to fetch quiz data. The server may be down.",
  },
};

/**
 * Root AppErrorBoundary fallback state (Story 33-6): single `h1`, a longer
 * message that wraps at 320px, and the "Reload page" retry label.
 */
export const Edge: Story = {
  args: {
    headingLevel: "h1",
    retryLabel: "Reload page",
    title: "Something went wrong",
    error:
      "Something went wrong while showing this page. Reloading usually fixes it. If the problem continues, check your connection and try again.",
  },
  parameters: {
    viewport: { defaultViewport: "mobileSmall" },
  },
};
