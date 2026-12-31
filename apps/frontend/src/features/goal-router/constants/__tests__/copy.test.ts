// @vitest-environment node
/**
 * @file constants/__tests__/copy.test.ts
 * @description Pinned goal-router labels (Story 30-4 / 30-5 design gate).
 */
import { describe, it, expect } from "vitest";
import {
  GUEST_SAVED_LABEL,
  GUEST_UPSELL_CTA,
  GUEST_UPSELL_DESCRIPTION,
  GUEST_UPSELL_TITLE,
  HANDOFF_CTA,
  SKILL_MODE_LABELS,
  SYLLABUS_LABELS,
  TONE_GATE_LINK_LABEL,
  TRACK_LABELS,
  handoffPrompt,
  syllabusLabel,
} from "../copy";
import {
  PREVIEW_EMPTY_DESCRIPTION,
  PREVIEW_EMPTY_TITLE,
  PREVIEW_ERROR_DESCRIPTION,
  PREVIEW_ERROR_TITLE,
  PREVIEW_SECTION_LABEL,
  PREVIEW_SLOT_EMPTY_DESCRIPTIONS,
  PREVIEW_SLOT_EMPTY_TITLE,
} from "../steps";

describe("goal-router copy", () => {
  it("pins the guest saved label and GuestUpsell copy", () => {
    expect(GUEST_SAVED_LABEL).toBe("Saved on this device — sign in to save your track");
    expect(GUEST_UPSELL_TITLE).toBe("Save your track");
    expect(GUEST_UPSELL_DESCRIPTION).toBe(
      "Your track is saved on this device. Sign in to keep it across devices.",
    );
    expect(GUEST_UPSELL_CTA).toBe("Create an account to save your track");
    expect(HANDOFF_CTA).toBe("Save my choice");
  });

  it("labels tracks and the one modelled syllabus", () => {
    expect(TRACK_LABELS.standard_hsk).toBe("Standard HSK");
    expect(TRACK_LABELS.fast_casual).toBe("Fast Casual");
    expect(SYLLABUS_LABELS["2025"]).toBe("HSK 3.0 (2025)");
    expect(syllabusLabel("2025")).toBe("HSK 3.0 (2025)");
    expect(syllabusLabel(null)).toBeNull();
    // HSK 2.0 is not modelled and must never be a label the router can present.
    expect(Object.values(SYLLABUS_LABELS).join(" ")).not.toMatch(/HSK 2\.0/);
  });

  it("pins the router → tone-gate link label (Story 31-9)", () => {
    expect(TONE_GATE_LINK_LABEL).toBe("Take the tone gate");
  });

  it("names the track in the authenticated handoff prompt", () => {
    expect(handoffPrompt("standard_hsk")).toBe(
      "You chose Standard HSK on this device. Save it to your account?",
    );
    expect(handoffPrompt("fast_casual")).toBe(
      "You chose Fast Casual on this device. Save it to your account?",
    );
  });

  it("pins the preview copy (Story 35-14)", () => {
    expect(PREVIEW_EMPTY_TITLE).toBe("No loop previews for this goal yet");
    expect(PREVIEW_EMPTY_DESCRIPTION).toBe(
      "Your choice above still applies. You can start it below or go back to change your answers.",
    );
    expect(PREVIEW_SLOT_EMPTY_TITLE).toBe("No preview for this loop yet");
    expect(PREVIEW_SLOT_EMPTY_DESCRIPTIONS.standard_hsk).toBe(
      "There is no Standard HSK sample to show for this goal yet. Your choice above still applies.",
    );
    expect(PREVIEW_SLOT_EMPTY_DESCRIPTIONS.fast_casual).toBe(
      "There is no Fast Casual sample to show for this goal yet. Your choice above still applies.",
    );
    expect(PREVIEW_ERROR_TITLE).toBe("Could not load the loop previews");
    expect(PREVIEW_ERROR_DESCRIPTION).toBe("We could not load the loop previews. Try again.");
    expect(PREVIEW_SECTION_LABEL).toBe("Loop previews");
    expect(SKILL_MODE_LABELS.listening_speaking).toBe("Listening & speaking");
    expect(SKILL_MODE_LABELS.reading_recognition).toBe("Reading & recognition");
    expect(SKILL_MODE_LABELS.writing).toBe("Writing");
  });
});
