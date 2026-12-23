/**
 * @file HubMnemonicSection.test.tsx
 * @description Tests for HubMnemonicSection component
 * Story 20.2: Mnemonic Display UI
 *
 * Tests: phase gate, loading, empty, display, editing, error, timeout, pictograph states.
 */

import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Use vi.hoisted for variables that vi.mock factories reference
const { mockGetMnemonic, mockUsePhaseGate, mockUseAuth } = vi.hoisted(() => ({
  mockGetMnemonic: vi.fn(),
  mockUsePhaseGate: vi.fn(),
  mockUseAuth: vi.fn(),
}));

vi.mock("../../../services", () => ({
  getMnemonic: mockGetMnemonic,
  generateMnemonic: vi.fn(),
  updateMnemonic: vi.fn(),
  deleteMnemonic: vi.fn(),
}));

vi.mock("../../../constants", () => ({
  PICTOGRAPH_CHARS: new Set(["人", "大", "小", "口", "目", "山", "水", "火", "日", "月"]),
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  usePhaseGate: () => mockUsePhaseGate(),
}));

vi.mock("features/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("@coji831/spine-react", async () => {
  const actual = await vi.importActual("@coji831/spine-react");

  return {
    ...(typeof actual === "object" && actual !== null ? actual : {}),
    Spinner: ({ size }: { size?: string }) => (
      <div data-testid="spinner" data-size={size}>
        Spinner
      </div>
    ),
    Textarea: ({
      value,
      onChange,
      ...props
    }: {
      value: string;
      onChange: (v: string) => void;
      [key: string]: unknown;
    }) => <textarea value={value} onChange={(e) => onChange(e.target.value)} {...props} />,
    Modal: ({
      isOpen,
      title,
      children,
      footer,
      onClose,
    }: {
      isOpen: boolean;
      title?: string;
      children: React.ReactNode;
      footer?: React.ReactNode;
      onClose?: () => void;
    }) =>
      isOpen ? (
        <div data-testid="modal" role="dialog">
          <h2>{title}</h2>
          <div>{children}</div>
          {footer && <div data-testid="modal-footer">{footer}</div>}
          <button onClick={onClose}>Close</button>
        </div>
      ) : null,
  };
});

vi.mock("shared/components", async () => {
  const actual = await vi.importActual("shared/components");

  // Create a mock MnemonicCard that renders enough for test assertions
  const MockMnemonicCard = ({
    character,
    classification,
    story,
    isEdited,
    onEdit,
    onRegenerate,
    isLoading,
    isGenerating,
  }: {
    character: string;
    classification?: string | null;
    story: string;
    isEdited: boolean;
    onEdit?: () => void;
    onRegenerate?: () => void;
    isLoading?: boolean;
    isGenerating?: boolean;
  }) => {
    if (isLoading || isGenerating) {
      return (
        <div
          role="status"
          aria-label={isGenerating ? "Generating mnemonic story" : "Loading mnemonic story"}
        >
          Loading story…
        </div>
      );
    }
    return (
      <div>
        {classification && <span>{classification}</span>}
        {!story && classification === "pictograph" && (
          <div>
            <p>
              This character (&ldquo;{character}&rdquo;) is a simple pictograph&mdash; its meaning
              is directly represented by its form.
            </p>
          </div>
        )}
        {story && <div>{story}</div>}
        {isEdited && <span>(edited)</span>}
        {onEdit && (
          <button aria-label="Edit mnemonic story" onClick={onEdit}>
            ✏️
          </button>
        )}
        {onRegenerate && (
          <button aria-label="Regenerate mnemonic story" onClick={onRegenerate}>
            🔄
          </button>
        )}
      </div>
    );
  };

  return {
    ...(typeof actual === "object" && actual !== null ? actual : {}),
    Button: ({
      children,
      onClick,
      ...props
    }: {
      children: React.ReactNode;
      onClick?: () => void;
      [key: string]: unknown;
    }) => (
      <button onClick={onClick} {...props}>
        {children}
      </button>
    ),
    GuestUpsell: ({ title, description }: { title: string; description: string }) => (
      <div data-testid="guest-upsell">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    ),
    MnemonicCard: MockMnemonicCard,
  };
});

import { HubMnemonicSection } from "../../HubMnemonicSection/HubMnemonicSection";
import type { MnemonicResponse } from "../../../services";

const SAMPLE_STORY = "A woman with a child is good.";
const SAMPLE_RESPONSE: MnemonicResponse = {
  id: "mne_001",
  characterGlyph: "好",
  story: SAMPLE_STORY,
  radicalIds: [],
  isEdited: false,
  isPictograph: false,
  createdAt: "",
  updatedAt: "",
};

describe("HubMnemonicSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePhaseGate.mockReturnValue({ phaseGate: { currentPhase: 3 } });
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
  });

  // ── Phase Gate ──────────────────────────────────────

  it("renders nothing when phase < 2", () => {
    mockUsePhaseGate.mockReturnValue({ phaseGate: { currentPhase: 1 } });
    const { container } = render(<HubMnemonicSection character="好" />);
    expect(container.innerHTML).toBe("");
  });

  it("renders section when phase >= 2", () => {
    mockUsePhaseGate.mockReturnValue({ phaseGate: { currentPhase: 2 } });
    render(<HubMnemonicSection character="好" />);
    // Should show loading state initially
    expect(screen.getByRole("status")).toBeTruthy();
  });

  // ── Loading State ───────────────────────────────────

  it("loading state renders with role='status'", () => {
    mockGetMnemonic.mockReturnValue(new Promise(() => {})); // Never resolves
    render(<HubMnemonicSection character="好" />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("Loading story…")).toBeTruthy();
  });

  // ── Empty State ─────────────────────────────────────

  it("empty state shows 'Generate Story' button", async () => {
    mockGetMnemonic.mockResolvedValue(null);
    render(<HubMnemonicSection character="好" />);

    // Wait for the async effect to complete and re-render
    await waitFor(() => {
      expect(mockGetMnemonic).toHaveBeenCalledWith("好");
    });

    await waitFor(() => {
      expect(screen.getByText("Generate Story")).toBeTruthy();
    });

    // The lexical hub sheet carries no primary at all — this is a ghost.
    expect(screen.getByText("Generate Story").closest("button")?.className).not.toContain(
      "sp-btn-primary",
    );
  });

  // ── Display State ───────────────────────────────────

  it("display state shows story text and action buttons", async () => {
    mockGetMnemonic.mockResolvedValue(SAMPLE_RESPONSE);
    render(<HubMnemonicSection character="好" />);

    await waitFor(() => {
      expect(screen.getByText(SAMPLE_STORY)).toBeTruthy();
    });

    expect(screen.getByLabelText("Edit mnemonic story")).toBeTruthy();
    expect(screen.getByLabelText("Regenerate mnemonic story")).toBeTruthy();
  });

  // ── Guest Gating (Bug 2) ───────────────────────────

  it("guest empty state shows GuestUpsell instead of the Generate button", async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    mockGetMnemonic.mockResolvedValue(null);
    render(<HubMnemonicSection character="好" />);

    await waitFor(() => {
      expect(mockGetMnemonic).toHaveBeenCalledWith("好");
    });

    expect(screen.getByTestId("guest-upsell")).toBeTruthy();
    expect(screen.getByText("Mnemonic stories")).toBeTruthy();
    expect(screen.queryByText("Generate Story")).toBeNull();
  });

  it("guest display state renders the shared story but hides edit/regenerate", async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    mockGetMnemonic.mockResolvedValue(SAMPLE_RESPONSE);
    render(<HubMnemonicSection character="好" />);

    // Story text still renders for guests (backend GET is optionalAuth).
    await waitFor(() => {
      expect(screen.getByText(SAMPLE_STORY)).toBeTruthy();
    });

    expect(screen.queryByLabelText("Edit mnemonic story")).toBeNull();
    expect(screen.queryByLabelText("Regenerate mnemonic story")).toBeNull();
    expect(screen.queryByTestId("guest-upsell")).toBeNull();
  });

  it("authenticated empty state keeps the Generate button", async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMnemonic.mockResolvedValue(null);
    render(<HubMnemonicSection character="好" />);

    await waitFor(() => {
      expect(screen.getByText("Generate Story")).toBeTruthy();
    });
    expect(screen.queryByTestId("guest-upsell")).toBeNull();
  });

  // ── Editing State ───────────────────────────────────

  it("editing state shows Textarea with Save/Cancel", async () => {
    mockGetMnemonic.mockResolvedValue(SAMPLE_RESPONSE);
    render(<HubMnemonicSection character="好" />);

    await waitFor(() => {
      expect(screen.getByText(SAMPLE_STORY)).toBeTruthy();
    });

    fireEvent.click(screen.getByLabelText("Edit mnemonic story"));

    await waitFor(() => {
      expect(screen.getByLabelText("Mnemonic story editor")).toBeTruthy();
    });
    expect(screen.getByText("Save")).toBeTruthy();
    expect(screen.getByText("Cancel")).toBeTruthy();
  });

  // ── Error State ─────────────────────────────────────

  it("error state shows message and Retry", async () => {
    mockGetMnemonic.mockRejectedValue(new Error("Failed to load"));
    render(<HubMnemonicSection character="好" />);

    await waitFor(() => {
      expect(screen.getByText("Retry")).toBeTruthy();
    });
    expect(screen.getByText("Failed to load mnemonic story.")).toBeTruthy();
  });

  // ── Pictograph State ────────────────────────────────

  it("pictograph state shows classification badge", () => {
    render(<HubMnemonicSection character="人" />);

    // MnemonicCard renders with classification="pictograph" for known pictographs
    expect(screen.getByText("pictograph")).toBeTruthy();
  });
});
