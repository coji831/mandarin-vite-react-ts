/**
 * @file hooks/__tests__/useBridgeTransition.test.tsx
 * @description Hook and reducer tests for the transition wizard (Epic 41 / Story 41-8): step
 * order, the confirm-only path into the result, the pending state after a failed confirm, the
 * manual retry that reuses the same Idempotency-Key (never an automatic re-send), and the guest
 * path. HTTP is mocked at the service boundary.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confirmBridgeTransition, fetchCarryover } from "../../services";
import {
  transitionReducer,
  useBridgeTransition,
  type TransitionState,
} from "../useBridgeTransition";

vi.mock("../../services", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services")>()),
  fetchCarryover: vi.fn(),
  confirmBridgeTransition: vi.fn(),
}));

/** A normalized 409 refusal, shaped as `apiClient` rejects it (`originalError` carries the body). */
function refusal() {
  return {
    status: 409,
    message: "Failed to confirm bridge transition",
    originalError: {
      response: {
        data: { code: "BRIDGE_NOT_FAST_CASUAL", message: "Failed to confirm bridge transition" },
      },
    },
  };
}

/** A normalized 500, shaped as `apiClient` rejects it. */
function serverError() {
  return {
    status: 500,
    message: "Failed to confirm bridge transition",
    originalError: { response: { data: { code: "UPDATE_FAILED" } } },
  };
}

const fetchMock = vi.mocked(fetchCarryover);
const confirmMock = vi.mocked(confirmBridgeTransition);

const SUMMARY = {
  carriedAudioCount: 3,
  carriedRecognitionCount: 2,
  residualByTier: {
    tier_1_recognition: 1,
    tier_2_handwriting: 0,
    tier_3_grammar: 4,
    tier_4_unseen_hsk: 7,
  },
};

const TRANSITION = {
  transitionId: "t-1",
  fromTrack: "fast_casual",
  toTrack: "standard_hsk",
  targetHskLevel: 1,
  carriedAudioCount: 3,
  carriedRecognitionCount: 2,
  dailyBridgeCap: 10,
  queueItemCount: 4,
  confirmedAt: null,
};

const INITIAL: TransitionState = {
  step: 1,
  confirmStatus: "idle",
  transition: null,
  replayed: false,
};

beforeEach(() => {
  fetchMock.mockReset();
  confirmMock.mockReset();
});

describe("transitionReducer", () => {
  it("advances through steps 1 and 2 only", () => {
    const s2 = transitionReducer(INITIAL, { type: "next" });
    expect(s2.step).toBe(2);
    expect(transitionReducer(s2, { type: "next" }).step).toBe(3);
    // Step 3 never advances by Continue; only a confirmed submit reaches step 4.
    expect(transitionReducer({ ...INITIAL, step: 3 }, { type: "next" }).step).toBe(3);
  });

  it("goes back, but not once the switch is confirmed", () => {
    expect(transitionReducer({ ...INITIAL, step: 3 }, { type: "back" }).step).toBe(2);
    const confirmed: TransitionState = {
      step: 4,
      confirmStatus: "confirmed",
      transition: TRANSITION,
      replayed: false,
    };
    expect(transitionReducer(confirmed, { type: "back" })).toEqual(confirmed);
  });

  it("moves to the result on a successful submit and to pending on a failure", () => {
    const sub = transitionReducer({ ...INITIAL, step: 3 }, { type: "submitStart" });
    expect(sub.confirmStatus).toBe("submitting");
    const ok = transitionReducer(sub, {
      type: "submitSuccess",
      transition: TRANSITION,
      replayed: true,
    });
    expect(ok).toMatchObject({ step: 4, confirmStatus: "confirmed", replayed: true });
    expect(transitionReducer(sub, { type: "submitFailure" }).confirmStatus).toBe("pending");
  });

  it("marks a refusal terminal on the cap step and does not go back from it", () => {
    const sub = transitionReducer({ ...INITIAL, step: 3 }, { type: "submitStart" });
    const refused = transitionReducer(sub, { type: "submitRefused" });
    expect(refused).toMatchObject({ step: 3, confirmStatus: "refused" });
    expect(transitionReducer(refused, { type: "back" })).toEqual(refused);
  });
});

describe("useBridgeTransition", () => {
  it("walks carryover, residual, then confirms into the result", async () => {
    fetchMock.mockResolvedValue(SUMMARY);
    confirmMock.mockResolvedValue({ transition: TRANSITION, replayed: false });
    const { result } = renderHook(() => useBridgeTransition());
    await waitFor(() => expect(result.current.carryover.status).toBe("ready"));

    act(() => result.current.handleContinue());
    act(() => result.current.handleContinue());
    expect(result.current.step).toBe(3);

    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.step).toBe(4));
    expect(result.current.confirmStatus).toBe("confirmed");
    expect(result.current.transition).toEqual(TRANSITION);
    expect(confirmMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the Idempotency-Key on a failed confirm and reuses it on manual retry", async () => {
    fetchMock.mockResolvedValue(SUMMARY);
    confirmMock
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ transition: TRANSITION, replayed: true });
    const { result } = renderHook(() => useBridgeTransition());
    await waitFor(() => expect(result.current.carryover.status).toBe("ready"));
    act(() => result.current.handleContinue());
    act(() => result.current.handleContinue());

    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.confirmStatus).toBe("pending"));
    expect(result.current.step).toBe(3);
    expect(confirmMock).toHaveBeenCalledTimes(1);

    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.step).toBe(4));
    expect(confirmMock).toHaveBeenCalledTimes(2);
    const firstKey = confirmMock.mock.calls[0][0];
    const secondKey = confirmMock.mock.calls[1][0];
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBe(firstKey);
    expect(result.current.replayed).toBe(true);
  });

  it("refuses a Fast Casual 409 terminally: no retry, no way back to the cap step", async () => {
    fetchMock.mockResolvedValue(SUMMARY);
    confirmMock.mockRejectedValue(refusal());
    const { result } = renderHook(() => useBridgeTransition());
    await waitFor(() => expect(result.current.carryover.status).toBe("ready"));
    act(() => result.current.handleContinue());
    act(() => result.current.handleContinue());

    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.confirmStatus).toBe("refused"));
    expect(result.current.step).toBe(3);

    act(() => result.current.handleConfirm());
    act(() => result.current.handleBack());
    expect(result.current.confirmStatus).toBe("refused");
    expect(result.current.step).toBe(3);
    expect(confirmMock).toHaveBeenCalledTimes(1);
  });

  it("keeps a 5xx confirm pending and retries with the same Idempotency-Key", async () => {
    fetchMock.mockResolvedValue(SUMMARY);
    confirmMock
      .mockRejectedValueOnce(serverError())
      .mockResolvedValueOnce({ transition: TRANSITION, replayed: false });
    const { result } = renderHook(() => useBridgeTransition());
    await waitFor(() => expect(result.current.carryover.status).toBe("ready"));
    act(() => result.current.handleContinue());
    act(() => result.current.handleContinue());

    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.confirmStatus).toBe("pending"));
    act(() => result.current.handleConfirm());
    await waitFor(() => expect(result.current.step).toBe(4));

    expect(confirmMock).toHaveBeenCalledTimes(2);
    expect(confirmMock.mock.calls[1][0]).toBe(confirmMock.mock.calls[0][0]);
  });

  it("resolves to guest and never confirms", async () => {
    fetchMock.mockResolvedValue(null);
    const { result } = renderHook(() => useBridgeTransition());

    await waitFor(() => expect(result.current.carryover.status).toBe("guest"));
    expect(confirmMock).not.toHaveBeenCalled();
  });
});
