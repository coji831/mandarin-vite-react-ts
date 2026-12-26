/**
 * AccountSection stories — signed in; a guest sees nothing.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { withAuth, withRouter } from "../../../../.storybook/decorators";
import { AccountSection } from "./AccountSection";

const meta: Meta<typeof AccountSection> = {
  title: "Auth/AccountSection",
  component: AccountSection,
  decorators: [withRouter(["/settings"])],
};

export default meta;
type Story = StoryObj<typeof AccountSection>;

export const SignedIn: Story = {
  decorators: [withAuth()],
};
