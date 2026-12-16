/**
 * Box stories — the 16 generic variants spine ships.
 *
 * The domain-backed families (tone planes, quiz states) are NOT here: they live in
 * the consumer (`styles/tone-surfaces.css`, `blueprint.css`), because a generic
 * container cannot know what a tone is.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, type BoxVariant } from "@coji831/spine-react";

const VARIANTS: BoxVariant[] = [
  "dark",
  "dark-alt",
  "dark-accent",
  "dark-accent-primary",
  "surface",
  "elevated",
  "error",
  "card",
  "card-elevated",
  "divider",
  "header",
  "dashed",
  "chip",
  "item",
  "pass",
  "fail",
];

const meta: Meta<typeof Box> = {
  title: "Shared/Box",
  component: Box,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    variant: { control: "select", options: VARIANTS },
    padding: { control: "select", options: ["none", "xs", "sm", "md", "lg", "xl", "2xl"] },
  },
};

export default meta;
type Story = StoryObj<typeof Box>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
      {VARIANTS.map((variant) => (
        <Box key={variant} variant={variant} padding="sm">
          <span className="font-xs">{variant}</span>
        </Box>
      ))}
    </div>
  ),
};
