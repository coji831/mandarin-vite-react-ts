/**
 * AppTopBar stories
 *
 * The slim global top bar: the Menu button, or a Close link on a screen without
 * tabs. Auth is threaded in as a prop; `withRouter` provides navigation.
 *
 * States: signed in · guest · recessed · without tabs (Close).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppTopBar } from "./AppTopBar";
import { withRouter } from "../../../../.storybook/decorators";

const meta: Meta<typeof AppTopBar> = {
  title: "Shared/AppTopBar",
  component: AppTopBar,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Slim global top bar (56px) with the Menu button on the right.",
      },
    },
  },
  decorators: [withRouter(["/"])],
};

export default meta;
type Story = StoryObj<typeof AppTopBar>;

export const Default: Story = {
  name: "Signed in",
  args: { isAuthenticated: true },
};

export const Guest: Story = {
  args: { isAuthenticated: false },
};

export const Recessed: Story = {
  args: { isAuthenticated: true, variant: "recessed" },
};

export const WithoutTabs: Story = {
  name: "Without tabs — Close",
  args: { isAuthenticated: true, closeTo: "/" },
};
