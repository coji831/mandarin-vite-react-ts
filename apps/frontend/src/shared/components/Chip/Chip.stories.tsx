/**
 * Chip stories — four variants across the three sizes, plus the states the
 * consumer actually uses: a leading glyph (the hanzi face lives in the consumer),
 * a `pinyin` subtitle, and the pressed form.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Chip, type ChipVariant } from "@coji831/spine-react";

const VARIANTS: ChipVariant[] = ["outline", "surface", "solid", "primary"];

const meta: Meta<typeof Chip> = {
  title: "Shared/Chip",
  component: Chip,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    variant: { control: "select", options: VARIANTS },
    size: { control: "select", options: ["sm", "md", "lg"] },
    interactive: { control: "boolean" },
    active: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof Chip>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {VARIANTS.map((variant) => (
        <div key={variant} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="font-xs text-secondary" style={{ width: 64 }}>
            {variant}
          </span>
          <Chip variant={variant} label="HSK 1" />
          <Chip variant={variant} label="HSK 2" size="sm" />
          <Chip variant={variant} label="HSK 3" size="lg" />
          {variant === "solid" ? (
            <Chip variant={variant} label="pressed" interactive active />
          ) : null}
        </div>
      ))}
    </div>
  ),
};

export const WithGlyph: Story = {
  name: "With glyph and subtitle",
  args: { variant: "surface", label: "ma", glyph: "妈", subtitle: "mā" },
};

export const Interactive: Story = {
  name: "Interactive — pressed",
  args: { variant: "primary", label: "Tone 1", interactive: true, active: true },
};
