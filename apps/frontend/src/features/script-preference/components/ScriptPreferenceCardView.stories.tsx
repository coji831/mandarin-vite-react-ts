/**
 * ScriptPreferenceCardView stories — props-based (Epic 49 Story 49-3), one per design-note state.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import {
  ScriptPreferenceCardView,
  type ScriptPreferenceCardViewProps,
} from "./ScriptPreferenceCardView";

const meta: Meta<ScriptPreferenceCardViewProps> = {
  title: "Features/ScriptPreference/ScriptPreferenceCard",
  component: ScriptPreferenceCardView,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    isGuest: false,
    isTraditional: false,
    isLoading: false,
    isSaving: false,
    isMapLoading: false,
    isOffline: false,
    loadFailed: false,
    saveFailed: false,
    mapFailed: false,
    toggle: () => {},
    retryLoad: () => {},
    retryMap: () => {},
  },
};

export default meta;
type Story = StoryObj<ScriptPreferenceCardViewProps>;

export const Default: Story = {};
export const On: Story = { args: { isTraditional: true } };
export const Guest: Story = { args: { isGuest: true } };
export const PreferenceLoading: Story = { args: { isLoading: true } };
export const LoadError: Story = { args: { loadFailed: true } };
export const Saving: Story = { args: { isTraditional: true, isSaving: true } };
export const SaveError: Story = { args: { saveFailed: true } };
export const Offline: Story = { args: { isOffline: true } };
export const MapLoading: Story = { args: { isTraditional: true, isMapLoading: true } };
export const MapFailure: Story = { args: { isTraditional: true, mapFailed: true } };
