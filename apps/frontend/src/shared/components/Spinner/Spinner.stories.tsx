/**
 * Spinner stories — four sizes on the canvas and on a saturated fill, plus the
 * labelled loading form that announces itself with `role="status"`.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Spinner, type SpinnerProps } from "@coji831/spine-react";

const SIZES: NonNullable<SpinnerProps["size"]>[] = ["xs", "sm", "md", "lg"];

const meta: Meta<typeof Spinner> = {
  title: "Shared/Spinner",
  component: Spinner,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: {
    size: { control: "select", options: SIZES },
    color: { control: "select", options: ["primary", "on-accent"] },
  },
};

export default meta;
type Story = StoryObj<typeof Spinner>;

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        {SIZES.map((size) => (
          <Spinner key={size} size={size} />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          gap: 16,
          alignItems: "center",
          background: "var(--accent-fill)",
          padding: 12,
          borderRadius: 8,
        }}
      >
        {SIZES.map((size) => (
          <Spinner key={size} size={size} color="on-accent" />
        ))}
      </div>
    </div>
  ),
};

export const Loading: Story = {
  name: "Loading — announced",
  render: () => (
    <div role="status" aria-live="polite" style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <Spinner size="sm" hidden />
      <span className="font-sm">Loading your review…</span>
    </div>
  ),
};
