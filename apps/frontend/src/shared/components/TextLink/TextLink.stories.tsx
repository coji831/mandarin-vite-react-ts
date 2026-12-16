/**
 * TextLink stories — the inline action form (a `<button>`, not an `<a>`):
 * resting and disabled. `aria-current` marks the active destination in a set.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextLink } from "@coji831/spine-react";

const meta: Meta<typeof TextLink> = {
  title: "Shared/TextLink",
  component: TextLink,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { disabled: { control: "boolean" }, onClick: { action: "clicked" } },
};

export default meta;
type Story = StoryObj<typeof TextLink>;

export const Default: Story = { args: { children: "See all reviews" } };

export const Disabled: Story = { args: { children: "See all reviews", disabled: true } };
