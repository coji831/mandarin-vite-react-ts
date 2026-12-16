/**
 * Modal stories — the three sizes, each opened by its own trigger so the
 * catalog is interactive rather than three stacked overlays.
 *
 * `onClose` is required: the panel traps focus and the scrim is not a close
 * affordance you can leave undefined.
 */
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Modal } from "@coji831/spine-react";
import { Button } from "shared/components";

type Size = "sm" | "md" | "lg";
const SIZES: Size[] = ["sm", "md", "lg"];

const meta: Meta<typeof Modal> = {
  title: "Shared/Modal",
  component: Modal,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof Modal>;

function SizeCatalog() {
  const [open, setOpen] = useState<Size | null>(null);
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {SIZES.map((size) => (
        <Button key={size} variant="secondary" size="sm" onClick={() => setOpen(size)}>
          Open {size}
        </Button>
      ))}
      <Modal
        isOpen={open !== null}
        onClose={() => setOpen(null)}
        size={open ?? "md"}
        title={`Size ${open ?? "md"}`}
        footer={
          <Button variant="primary" size="sm" onClick={() => setOpen(null)}>
            Done
          </Button>
        }
      >
        <p className="font-sm">
          One panel at a time: the size buttons swap which modal is open, so focus never lands
          inside a second overlay.
        </p>
      </Modal>
    </div>
  );
}

export const VariantCatalog: Story = {
  name: "Variant catalog — sizes",
  render: () => <SizeCatalog />,
};

export const Open: Story = {
  args: {
    isOpen: true,
    onClose: () => {},
    title: "End this session?",
    children: <p className="font-sm">Your progress so far is saved.</p>,
    footer: (
      <>
        <Button variant="secondary" size="sm">
          Keep going
        </Button>
        <Button variant="primary" size="sm">
          End session
        </Button>
      </>
    ),
  },
};
