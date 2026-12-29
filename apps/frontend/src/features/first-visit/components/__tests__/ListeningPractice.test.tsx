/**
 * @file features/first-visit/components/__tests__/ListeningPractice.test.tsx
 * @description Story 52-3 integration: the listening practice with the real hook and view. The drill service and the
 *   skip write are mocked at their boundary; the shared audio hook is replaced with a controllable status. Covers the
 *   intro frames, the pair flow (choice, check, right or wrong), no request for answers, Do this later, Finish practice,
 *   the load error and its retry, the random order of choices, the audio unavailable notice, and restart on leave.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioStatus } from "shared/audio";
import type { ToneGateDrill } from "features/tone-gate";

const mocks = vi.hoisted(() => ({
  getDrills: vi.fn(),
  putFirstRunSkip: vi.fn(),
  audio: {
    play: vi.fn(),
    stop: vi.fn(),
    status: "idle" as AudioStatus,
    error: null as string | null,
  },
}));

vi.mock("features/tone-gate", async (importOriginal) => ({
  ...(await importOriginal<typeof import("features/tone-gate")>()),
  getToneGateDrills: mocks.getDrills,
}));

vi.mock("../../services/firstRunService", () => ({
  putFirstRunSkip: mocks.putFirstRunSkip,
}));

vi.mock("shared/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("shared/hooks")>()),
  useAudioItemPlayback: () => mocks.audio,
}));

import { ListeningPractice } from "../ListeningPractice";

function makeDrills(count: number): ToneGateDrill[] {
  const readings = [
    ["mā", "má"],
    ["bā", "bà"],
  ];
  return Array.from({ length: count }, (_, index) => {
    const [firstPinyin, secondPinyin] = readings[index % readings.length];
    return {
      id: `gate-${String(index + 1).padStart(2, "0")}`,
      chinese: index % 2 === 0 ? "妈麻" : "八爸",
      firstPinyin,
      secondPinyin,
      firstTone: 1,
      secondTone: 2,
      tonePattern: "1+2",
      audioRef: `drills/gate-${index + 1}.mp3`,
    };
  });
}

function renderPractice() {
  return render(
    <MemoryRouter initialEntries={["/start/tone"]}>
      <Routes>
        <Route path="/" element={<div>Today page</div>} />
        <Route path="/start/tone" element={<ListeningPractice />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Walk the intro frames to the tones frame, then Continue to load the drills and open pair 1. */
async function openFirstPair(total = 20) {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText(`Listening practice: 1 of ${total}`);
}

describe("ListeningPractice (Story 52-3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.audio.status = "idle";
    mocks.audio.error = null;
    mocks.getDrills.mockResolvedValue(makeDrills(20));
    mocks.putFirstRunSkip.mockResolvedValue({ startSkipped: false, toneCheckSkipped: true });
    // Below one half: the correct reading is listed first.
    vi.spyOn(Math, "random").mockReturnValue(0.2);
  });

  it("shows the intro frames in order and Back returns to the first", () => {
    renderPractice();
    expect(screen.getByText("Initials and finals")).toBeInTheDocument();
    expect(screen.getByText("Finals: a, i, u, ang")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Four tones and neutral")).toBeInTheDocument();
    expect(screen.getByText("mā · má · mǎ · mà · ma")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Initials and finals")).toBeInTheDocument();
  });

  it("loads the drills on Continue and opens pair 1 with Check disabled until a choice", async () => {
    renderPractice();
    await openFirstPair();

    expect(mocks.getDrills).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Check" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "mā má" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "má mā" })).toBeInTheDocument();
  });

  it("shows Right after a correct check, then moves to the next pair", async () => {
    renderPractice();
    await openFirstPair();

    fireEvent.click(screen.getByRole("radio", { name: "mā má" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("Right. It was mā má.");
    expect(screen.getByText("妈 麻")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next pair" }));
    expect(await screen.findByText("Listening practice: 2 of 20")).toBeInTheDocument();
  });

  it("shows Not quite and the right reading after a wrong check", async () => {
    renderPractice();
    await openFirstPair();

    fireEvent.click(screen.getByRole("radio", { name: "má mā" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("Not quite. It was mā má.");
  });

  it("sends no request for an answer and saves nothing", async () => {
    renderPractice();
    await openFirstPair();

    fireEvent.click(screen.getByRole("radio", { name: "mā má" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    fireEvent.click(screen.getByRole("button", { name: "Next pair" }));
    await screen.findByText("Listening practice: 2 of 20");

    expect(mocks.getDrills).toHaveBeenCalledTimes(1);
    expect(mocks.putFirstRunSkip).not.toHaveBeenCalled();
  });

  it("Play speaks the pair's two characters through the shared audio", async () => {
    renderPractice();
    await openFirstPair();

    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(mocks.audio.play).toHaveBeenCalledWith("妈", { textIsChinese: true });
  });

  it("Do this later records the toneCheck skip and opens Today", async () => {
    renderPractice();
    fireEvent.click(screen.getByRole("button", { name: "Do this later" }));

    expect(await screen.findByText("Today page")).toBeInTheDocument();
    expect(mocks.putFirstRunSkip).toHaveBeenCalledWith("toneCheck", true);
  });

  it("Finish practice on the last pair clears the toneCheck skip and opens Today", async () => {
    mocks.getDrills.mockResolvedValue(makeDrills(1));
    renderPractice();
    await openFirstPair(1);

    fireEvent.click(screen.getByRole("radio", { name: "mā má" }));
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    fireEvent.click(screen.getByRole("button", { name: "Finish practice" }));

    expect(await screen.findByText("Today page")).toBeInTheDocument();
    expect(mocks.putFirstRunSkip).toHaveBeenCalledWith("toneCheck", false);
  });

  it("shows the load error with Try again and Do this later, and Try again loads the pairs", async () => {
    mocks.getDrills.mockRejectedValueOnce(new Error("offline"));
    renderPractice();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByText("We could not load the practice.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Do this later" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Listening practice: 1 of 20")).toBeInTheDocument();
    expect(mocks.getDrills).toHaveBeenCalledTimes(2);
  });

  it("puts the choices in random order", async () => {
    // At or above one half: the wrong reading is listed first.
    vi.mocked(Math.random).mockReturnValue(0.9);
    renderPractice();
    await openFirstPair();

    const labels = screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent);
    expect(labels).toEqual(["má mā", "mā má"]);
  });

  it("shows the audio unavailable notice when playback fails", () => {
    mocks.audio.status = "error";
    renderPractice();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Audio is unavailable right now.")).toBeInTheDocument();
  });

  it("leaving part way starts again at the intro", async () => {
    const { unmount } = renderPractice();
    await openFirstPair();
    unmount();

    renderPractice();
    await waitFor(() => expect(screen.getByText("Initials and finals")).toBeInTheDocument());
    expect(mocks.getDrills).toHaveBeenCalledTimes(1);
  });
});
