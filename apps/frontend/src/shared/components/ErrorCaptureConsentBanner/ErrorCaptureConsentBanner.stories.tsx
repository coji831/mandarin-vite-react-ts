/**
 * ErrorCaptureConsentBanner stories — the undecided consent surface (Story 33-7).
 *
 * Presentational only: `Default` and `Edge` pass `fn()` handlers as props.
 * Consent `granted`/`denied` are host states (banner absent), proven in the
 * `AppLayout` tests — not story exports (UIUX D-1 closed-set states).
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ErrorCaptureConsentBanner } from "./ErrorCaptureConsentBanner";

const meta: Meta<typeof ErrorCaptureConsentBanner> = {
  title: "Shared/ErrorCaptureConsentBanner",
  component: ErrorCaptureConsentBanner,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    onAllow: { action: "allowed" },
    onDecline: { action: "declined" },
  },
};

export default meta;
type Story = StoryObj<typeof ErrorCaptureConsentBanner>;

export const Default: Story = {
  args: {
    onAllow: fn(),
    onDecline: fn(),
  },
};

/** 320px reflow: the long body copy wraps and the ghost button drops below the primary. */
export const Edge: Story = {
  args: {
    onAllow: fn(),
    onDecline: fn(),
  },
  parameters: {
    viewport: { defaultViewport: "mobileSmall" },
  },
};
