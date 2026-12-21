/**
 * useMadeForYou.test.tsx — Epic 44 / Story 44-07. The build state machine maps each generate outcome to its state:
 * success, STUDIED_SET_EMPTY (empty), QUOTA_EXHAUSTED (quota-exhausted), CONTENT_REJECTED (error), offline (no request),
 * and the guest counter from the server response. The HTTP client is faked at the `apiClient` boundary.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

let mockAuthenticated = true;
let mockOnline = true;

vi.mock("features/auth", () => ({
  useAuth: () => ({ isAuthenticated: mockAuthenticated, isLoading: false }),
}));

vi.mock("features/audio-first", () => ({
  useOnlineStatus: () => mockOnline,
}));

vi.mock("shared/api", () => ({
  apiClient: { post: vi.fn() },
}));

import { apiClient } from "shared/api";
import { useMadeForYou, formatResetTime } from "../useMadeForYou";

const post = vi.mocked(apiClient.post);

const LESSON_RESPONSE = {
  data: {
    success: true,
    data: {
      content: {
        contentId: "lesson-1",
        sanitized: true,
        items: [{ kind: "word", contentId: "w-1", text: "学习 (xuéxí) to study" }],
      },
      quotaRemaining: null,
      resetAt: "2026-12-22T00:00:00.000Z",
    },
  },
};

function refusal(status: number, code: string, message = "refused") {
  return Object.assign(new Error(message), {
    status,
    code,
    message,
    originalError: { response: { data: { code, message } } },
  });
}

describe("useMadeForYou", () => {
  beforeEach(() => {
    mockAuthenticated = true;
    mockOnline = true;
    post.mockReset();
  });

  it("starts idle and sends the made-for-you request on build", async () => {
    post.mockResolvedValue(LESSON_RESPONSE);
    const { result } = renderHook(() => useMadeForYou());
    expect(result.current.status).toBe("idle");
    await act(async () => result.current.build());
    expect(post).toHaveBeenCalledWith("/v1/assistant/generate/content", {
      kind: "made_for_you",
      targetCount: 5,
    });
    expect(result.current.status).toBe("populated");
    expect(result.current.items).toHaveLength(1);
  });

  it("maps STUDIED_SET_EMPTY to the empty state", async () => {
    post.mockRejectedValue(refusal(409, "STUDIED_SET_EMPTY"));
    const { result } = renderHook(() => useMadeForYou());
    await act(async () => result.current.build());
    expect(result.current.status).toBe("empty");
  });

  it("maps QUOTA_EXHAUSTED to quota-exhausted with the server message as the reason", async () => {
    post.mockRejectedValue(refusal(429, "QUOTA_EXHAUSTED", "Quota is used up for today."));
    const { result } = renderHook(() => useMadeForYou());
    await act(async () => result.current.build());
    expect(result.current.status).toBe("quota-exhausted");
    expect(result.current.submitDisabled).toBe(true);
    expect(result.current.submitReason).toContain("Quota is used up for today.");
  });

  it("maps a Guardian rejection to the error state", async () => {
    post.mockRejectedValue(refusal(422, "CONTENT_REJECTED"));
    const { result } = renderHook(() => useMadeForYou());
    await act(async () => result.current.build());
    expect(result.current.status).toBe("error");
  });

  it("sends no request and shows offline when the browser is offline", async () => {
    mockOnline = false;
    const { result } = renderHook(() => useMadeForYou());
    await act(async () => result.current.build());
    expect(post).not.toHaveBeenCalled();
    expect(result.current.status).toBe("offline");
    expect(result.current.submitDisabled).toBe(true);
  });

  it("shows the guest remaining count from the server response", async () => {
    mockAuthenticated = false;
    post.mockResolvedValue({
      data: { success: true, data: { ...LESSON_RESPONSE.data.data, quotaRemaining: 2 } },
    });
    const { result } = renderHook(() => useMadeForYou());
    expect(result.current.guestNotice).toBe("Lessons are limited for guests. Sign in for more.");
    await act(async () => result.current.build());
    expect(result.current.guestNotice).toBe("Guest lessons left: 2.");
    expect(result.current.submitDisabled).toBe(false);
  });

  it("disables the guest submit at zero remaining and states the reset time", async () => {
    mockAuthenticated = false;
    post.mockResolvedValue({
      data: { success: true, data: { ...LESSON_RESPONSE.data.data, quotaRemaining: 0 } },
    });
    const { result } = renderHook(() => useMadeForYou());
    await act(async () => result.current.build());
    expect(result.current.submitDisabled).toBe(true);
    expect(result.current.submitReason).toContain("No guest lessons left.");
    expect(result.current.submitReason).toContain("Resets at");
  });

  it("returns null for a reset time that is not a date", () => {
    expect(formatResetTime("not a date")).toBeNull();
  });
});
