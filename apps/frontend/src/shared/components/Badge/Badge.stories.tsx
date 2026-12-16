/**
 * Badge stories — the three variants, at the sizes they are actually used at
 * (a count on an icon, a label on a card corner).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge, type BadgeVariant } from "@coji831/spine-react";

const VARIANTS: BadgeVariant[] = ["primary", "surface", "accent"];

const meta: Meta<typeof Badge> = {
  title: "Shared/Badge",
  component: Badge,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { variant: { control: "select", options: VARIANTS } },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
};
