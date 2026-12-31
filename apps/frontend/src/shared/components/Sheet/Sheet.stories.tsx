/**
 * Sheet stories — bottom sheet on a phone, side panel above 767px (switch the
 * viewport). The open stories carry the top menu, its first consumer.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "@coji831/spine-react";
import { useSheetDemo } from "shared/hooks";
import { withRouter } from "../../../../.storybook/decorators";
import { TopMenuLinks } from "../AppTopBar/TopMenu";
import "../AppTopBar/AppTopBar.css";
import { Sheet } from "./Sheet";

const meta: Meta<typeof Sheet> = {
  title: "Shared/Sheet",
  component: Sheet,
  tags: ["autodocs"],
  decorators: [withRouter(["/"])],
  parameters: { layout: "fullscreen" },
  args: { isOpen: true, onClose: () => {}, title: "Menu" },
};

export default meta;
type Story = StoryObj<typeof Sheet>;

function Trigger() {
  const { isOpen, setIsOpen } = useSheetDemo();
  return (
    <div className="p-md">
      <Button variant="secondary" aria-haspopup="dialog" onClick={() => setIsOpen(true)}>
        Open sheet
      </Button>
      <Sheet isOpen={isOpen} onClose={() => setIsOpen(false)} title="Menu">
        <TopMenuLinks isAuthenticated onSelect={() => setIsOpen(false)} />
      </Sheet>
    </div>
  );
}

export const Default: Story = {
  name: "Closed",
  render: () => <Trigger />,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "Open sheet" });
    await userEvent.click(trigger);
    await userEvent.keyboard("{Escape}");
    await expect(trigger).toHaveFocus();
  },
};

export const OpenSignedIn: Story = {
  name: "Open — signed in",
  args: { children: <TopMenuLinks isAuthenticated /> },
};

export const OpenGuest: Story = {
  name: "Open — guest",
  args: { children: <TopMenuLinks isAuthenticated={false} /> },
};

export const Edge: Story = {
  name: "Long content",
  args: {
    title: "Long content",
    children: (
      <div className="flex flex-col gap-sm">
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i} className="m-0 text-secondary">
            Line {i + 1}: the body scrolls and Close stays on screen.
          </p>
        ))}
        <Button variant="secondary">Last control</Button>
      </div>
    ),
  },
};
