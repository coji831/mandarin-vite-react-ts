/**
 * Grid stories — the four column counts, plus the two states it has to survive:
 * a loading list of skeletons and the empty one.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Empty as SpineEmpty, Grid, Skeleton } from "@coji831/spine-react";

const COLUMNS = [1, 2, 3, 4] as const;

const meta: Meta<typeof Grid> = {
  title: "Shared/Grid",
  component: Grid,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: { columns: { control: "select", options: COLUMNS } },
};

export default meta;
type Story = StoryObj<typeof Grid>;

function Tile({ children }: { children: React.ReactNode }) {
  // `Grid` renders role="list" so it can carry an accessible name; its children
  // must therefore be list items (spine/packages/react/src/Grid.tsx:24-25).
  return (
    <div role="listitem">
      <Box variant="card" padding="md">
        <span className="font-sm">{children}</span>
      </Box>
    </div>
  );
}

export const VariantCatalog: Story = {
  name: "Variant catalog",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {COLUMNS.map((columns) => (
        <div key={columns}>
          <span className="font-xs text-secondary">{columns} column(s)</span>
          <Grid columns={columns} aria-label={`${columns} column grid`}>
            {Array.from({ length: 4 }, (_, i) => (
              <Tile key={i}>Tile {i + 1}</Tile>
            ))}
          </Grid>
        </div>
      ))}
    </div>
  ),
};

export const Loading: Story = {
  render: () => (
    <Grid columns={3} aria-label="Loading lessons">
      <div role="listitem">
        <Skeleton variant="card" count={3} />
      </div>
    </Grid>
  ),
};

export const Empty: Story = {
  render: () => (
    <Grid columns={1} aria-label="No lessons">
      <div role="listitem">
        <SpineEmpty title="No lessons yet" description="Pick a level to start." />
      </div>
    </Grid>
  ),
};
