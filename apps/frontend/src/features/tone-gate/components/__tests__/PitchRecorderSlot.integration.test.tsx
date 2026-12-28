/**
 * @file components/__tests__/PitchRecorderSlot.integration.test.tsx
 * @description Integration test wiring the real registered `PitchRecorder`
 * behind the step-3 provider slot through `ToneGateWizard` (Epic 31 Story 31-8;
 * the spoken check is no longer routed at `/start/tone`, its code and this test stay;
 * README Design note §4): mocked `getUserMedia` / `AudioContext` /
 * `MediaRecorder` capture a take, the wizard posts it with the take id as the
 * Idempotency-Key, and the server verdict renders through the recorder. Also
 * covers mic permission denied (no scoring POST, no pass).
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "features/auth";
import { PitchRecorderSlot } from "../PitchRecorderSlot";
import { ToneGateWizard } from "../ToneGateWizard";
import type { PitchVerdict } from "shared/components";
import { server } from "src/mocks/server";
import type { ToneGateDrill } from "../../types";

const STATUS_URL = "http://localhost:3001/api/v1/tone-gate/status";
const DRILLS_URL = "http://localhost:3001/api/v1/tone-gate/drills";
const ATTEMPTS_URL = "http://localhost:3001/api/v1/tone-gate/attempts";
const PHASE_GATE_URL = "http://localhost:3001/api/v1/progression/phase-gate";

const GUEST_AUTH: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  login: async () => {},
  register: async () => ({
    id: "u-test",
    email: "test@example.com",
    displayName: null,
    createdAt: "",
    updatedAt: "",
  }),
  logout: async () => {},
  refreshTokens: async () => "guest-token",
};

const DRILL: ToneGateDrill = {
  id: "gate-01",
  chinese: "妈麻",
  firstPinyin: "mā",
  secondPinyin: "má",
  firstTone: 1,
  secondTone: 2,
  tonePattern: "1+2",
  audioRef: "audio/tone-gate/gate-01.mp3",
};

const VERDICT: PitchVerdict = {
  syllables: [
    { index: 0, tone: 1, verdict: "pass", label: "mā — high and level" },
    { index: 1, tone: 2, verdict: "pass", label: "má — rising" },
  ],
  summary: "Both syllables matched the target contour.",
};

let getUserMediaMock: ReturnType<typeof vi.fn>;

function installAudioMocks() {
  const stream = {
    getTracks: () => [{ stop: vi.fn() }],
  } as unknown as MediaStream;
  getUserMediaMock = vi.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: getUserMediaMock },
  });

  const analyser = {
    fftSize: 2048,
    getFloatTimeDomainData: (frame: Float32Array) => {
      for (let i = 0; i < frame.length; i += 1) {
        frame[i] = Math.sin((2 * Math.PI * 220 * i) / 44100);
      }
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const context = {
    sampleRate: 44100,
    createMediaStreamSource: () => source,
    createAnalyser: () => analyser,
    close: vi.fn().mockResolvedValue(undefined),
  };
  class FakeAudioContext {
    constructor() {
      return context as unknown as AudioContext;
    }
  }
  Object.defineProperty(window, "AudioContext", {
    configurable: true,
    value: FakeAudioContext,
  });

  class FakeMediaRecorder {
    state: "inactive" | "recording" = "inactive";
    mimeType = "audio/webm";
    ondataavailable: ((event: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["audio-bytes"], { type: "audio/webm" }) });
      this.onstop?.();
    }
  }
  Object.defineProperty(globalThis, "MediaRecorder", {
    configurable: true,
    value: FakeMediaRecorder,
  });
}

function renderSpokenCheck() {
  return render(
    <AuthContext.Provider value={GUEST_AUTH}>
      <MemoryRouter initialEntries={["/start/tone"]}>
        <ToneGateWizard recorderSlot={PitchRecorderSlot} />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

async function goToStep3(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole("heading", { level: 1, name: "Initials and finals" });
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { level: 1, name: "Four tones and neutral" });
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { level: 1, name: "Tone-pair drills" });
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  localStorage.clear();
  installAudioMocks();
  server.use(
    http.get(PHASE_GATE_URL, () =>
      HttpResponse.json({
        id: "guest-unlocked",
        currentPhase: 1,
        phase1Passed: false,
        phase2Passed: false,
        phase3Passed: false,
        phase4Unlocked: false,
        isGuest: true,
        qualificationScore: null,
        placedPhase: null,
        phase1Retention: null,
        phase2Retention: null,
        phase3Retention: null,
        gateCriteria: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      }),
    ),
    http.get(STATUS_URL, () => HttpResponse.json({ passed: false })),
    http.get(DRILLS_URL, () => HttpResponse.json([DRILL])),
  );
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

describe("Spoken tone check — real PitchRecorder behind the provider slot", () => {
  it("records a take, posts it with the take id as Idempotency-Key, and renders the server verdict", async () => {
    const user = userEvent.setup();
    let receivedKey: string | null = null;
    let receivedDrillId: string | null = null;
    server.use(
      http.post(ATTEMPTS_URL, async ({ request }) => {
        receivedKey = request.headers.get("Idempotency-Key");
        const form = await request.formData();
        receivedDrillId = String(form.get("drillId"));
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );

    renderSpokenCheck();
    await goToStep3(user);

    // The adapter mapped the slot prompt + target 1:1 onto PitchRecorder.
    expect(screen.getByText("mā má")).toBeInTheDocument();
    expect(screen.getByText("Tone pattern: 1+2")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Tone-pair drill progress" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Record" }));
    const stop = await screen.findByRole("button", { name: "Stop recording" });
    expect(getUserMediaMock).toHaveBeenCalledWith({ audio: true });

    await user.click(stop);

    await waitFor(() => expect(screen.getByText("Tone 1 · Pass")).toBeInTheDocument());
    expect(receivedDrillId).toBe("gate-01");
    expect(receivedKey).toBeTruthy();
    // Per-syllable verdict: icon + text (never colour alone).
    expect(screen.getByText("mā — high and level")).toBeInTheDocument();
    expect(screen.getByText("Tone 2 · Pass")).toBeInTheDocument();
    // The page column's single live region announces the server summary.
    expect(
      screen
        .getAllByRole("status")
        .some((node) =>
          (node.textContent ?? "").includes("Both syllables matched the target contour."),
        ),
    ).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // The scored drill now enables the wizard's primary CTA.
    expect(screen.getByRole("button", { name: "See result" })).toBeEnabled();
  });

  it("mic permission denied shows the recorder error and makes no scoring POST", async () => {
    const user = userEvent.setup();
    getUserMediaMock.mockRejectedValueOnce({ name: "NotAllowedError" });
    let posts = 0;
    server.use(
      http.post(ATTEMPTS_URL, () => {
        posts += 1;
        return HttpResponse.json({ status: "in_progress", verdict: VERDICT });
      }),
    );

    renderSpokenCheck();
    await goToStep3(user);

    await user.click(screen.getByRole("button", { name: "Record" }));

    expect(await screen.findByText("Microphone access is blocked")).toBeInTheDocument();
    expect(
      screen.getByText("Microphone permission was denied. Allow microphone access and try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try recording again" })).toBeInTheDocument();
    expect(posts).toBe(0);
    expect(screen.getByRole("button", { name: "See result" })).toBeDisabled();
  });
});
