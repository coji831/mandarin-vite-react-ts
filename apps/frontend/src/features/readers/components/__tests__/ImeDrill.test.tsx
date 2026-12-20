/**
 * @file components/__tests__/ImeDrill.test.tsx
 * @description The IME drill (Epic 40 / Story 40-7): accepts only the correct candidate,
 * feedback is text in a live region, and the loading, empty and error states render.
 * The server verdict is mocked; the component never decides correctness itself.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImeDrill } from "../ImeDrill";

const mockFetchHomophones = vi.fn();
const mockVerify = vi.fn();

vi.mock("../../services/imeDrillService", () => ({
  fetchCharacterHomophones: (glyph: string) => mockFetchHomophones(glyph),
  verifyTypingCandidate: (itemId: string, candidate: string) => mockVerify(itemId, candidate),
}));

const SHI_HOMOPHONES = {
  glyph: "是",
  readings: [
    {
      pinyin: "shi",
      tone: 4,
      homophones: [
        { glyph: "事", pinyin: "shi", tone: 4, meaning: null },
        { glyph: "市", pinyin: "shi", tone: 4, meaning: null },
      ],
    },
  ],
};

describe("ImeDrill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The server is the judge: the target character is the only correct answer.
    mockVerify.mockImplementation((_itemId: string, candidate: string) =>
      Promise.resolve({ is_correct: candidate === "是" }),
    );
  });

  it("shows the Pinyin prompt and the candidates as pressable chips", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);

    render(<ImeDrill glyph="是" />);

    expect(await screen.findByText("shì")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Candidate 是" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Candidate 事" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Candidate 市" })).toBeInTheDocument();
  });

  it("keeps Check disabled until a candidate is picked", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);
    render(<ImeDrill glyph="是" />);

    const check = await screen.findByRole("button", { name: "Check" });
    expect(check).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Candidate 事" }));
    expect(check).toBeEnabled();
    expect(screen.getByRole("button", { name: "Candidate 事" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("a wrong candidate gets text feedback and can be retried", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);
    render(<ImeDrill glyph="是" />);

    await userEvent.click(await screen.findByRole("button", { name: "Candidate 事" }));
    await userEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(mockVerify).toHaveBeenCalledWith("是", "事");
    expect(
      await screen.findByText("Not that one. Pick another candidate and check again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Candidate 是" })).toBeEnabled();
  });

  it("accepts only the correct candidate and locks the drill with text feedback", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);
    render(<ImeDrill glyph="是" />);

    await userEvent.click(await screen.findByRole("button", { name: "Candidate 是" }));
    await userEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(
      await screen.findByText("Correct. That is the character for this Pinyin."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Candidate 事" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
  });

  it("feedback sits in a polite live region", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);
    render(<ImeDrill glyph="是" />);

    await userEvent.click(await screen.findByRole("button", { name: "Candidate 事" }));
    await userEvent.click(screen.getByRole("button", { name: "Check" }));

    const feedback = await screen.findByText(/Not that one/);
    expect(feedback).toHaveAttribute("aria-live", "polite");
  });

  it("shows a text error when the check request fails", async () => {
    mockFetchHomophones.mockResolvedValue(SHI_HOMOPHONES);
    mockVerify.mockRejectedValue(new Error("network"));
    render(<ImeDrill glyph="是" />);

    await userEvent.click(await screen.findByRole("button", { name: "Candidate 事" }));
    await userEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(await screen.findByText("Could not check that answer. Try again.")).toBeInTheDocument();
  });

  it("shows a loading state while the candidates load", () => {
    mockFetchHomophones.mockReturnValue(new Promise(() => {}));
    render(<ImeDrill glyph="是" />);

    expect(screen.getByText("Loading candidates")).toBeInTheDocument();
  });

  it("shows an Empty state when no other character shares the Pinyin", async () => {
    mockFetchHomophones.mockResolvedValue({ glyph: "是", readings: [] });
    render(<ImeDrill glyph="是" />);

    expect(await screen.findByText("No candidates for this character yet")).toBeInTheDocument();
  });

  it("shows an error with a retry that refetches the candidates", async () => {
    mockFetchHomophones
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(SHI_HOMOPHONES);
    render(<ImeDrill glyph="是" />);

    await userEvent.click(await screen.findByRole("button", { name: "Retry" }));

    await waitFor(() => expect(mockFetchHomophones).toHaveBeenCalledTimes(2));
    expect(mockFetchHomophones).toHaveBeenLastCalledWith("是");
    expect(await screen.findByRole("button", { name: "Candidate 是" })).toBeInTheDocument();
  });
});
