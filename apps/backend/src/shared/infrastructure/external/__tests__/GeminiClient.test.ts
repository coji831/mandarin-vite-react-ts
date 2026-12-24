/**
 * @file apps/backend/src/shared/infrastructure/external/__tests__/GeminiClient.test.ts
 * @description Unit tests for `GeminiClient.generateContent` + `usageMetadata`
 * parsing (Epic 34 / Story 34-4, P7): thoughtsTokenCount included, absent
 * usageMetadata → zeros, request options (responseMimeType / maxTokens /
 * temperature / timeoutMs), empty candidates, and the `generateText` wrapper.
 * The Google JWT + node-fetch are mocked — no real Gemini call.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

process.env.GEMINI_API_CREDENTIALS_RAW = JSON.stringify({
  client_email: "gemini-test@example.com",
  private_key: "test-key",
});

const { fetchMock, infoMock, errorMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  infoMock: vi.fn(),
  errorMock: vi.fn(),
}));

vi.mock("node-fetch", () => ({ default: fetchMock }));
vi.mock("google-auth-library", () => ({
  JWT: class {
    async getAccessToken() {
      return { token: "test-access-token" };
    }
  },
}));
vi.mock("../../../utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: infoMock,
    warn: vi.fn(),
    error: errorMock,
    debug: vi.fn(),
  })),
}));

const { GeminiClient, GeminiEmptyResponseError, GeminiTimeoutError, parseGeminiUsage } =
  await import("../GeminiClient.js");
const { config } = await import("../../../config/index.js");

function mockFetchJson(body: unknown) {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    text: async () => JSON.stringify(body),
  });
}

describe("parseGeminiUsage (Story 34-4 / P7)", () => {
  it("parses prompt, candidates + thoughts, and total token counts", () => {
    expect(
      parseGeminiUsage({
        promptTokenCount: 12,
        candidatesTokenCount: 20,
        thoughtsTokenCount: 8,
        totalTokenCount: 40,
      }),
    ).toEqual({ inputTokens: 12, outputTokens: 28, totalTokens: 40 });
  });

  it("returns zeros when usageMetadata is absent or partial", () => {
    expect(parseGeminiUsage(undefined)).toEqual({
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    });
    expect(parseGeminiUsage({ promptTokenCount: 5 })).toEqual({
      inputTokens: 5,
      outputTokens: 0,
      totalTokens: 5,
    });
  });
});

describe("GeminiClient.generateContent (Story 34-4)", () => {
  let client: InstanceType<typeof GeminiClient>;

  beforeEach(() => {
    fetchMock.mockReset();
    infoMock.mockReset();
    errorMock.mockReset();
    client = new GeminiClient();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns text, finishReason, usage (incl. thoughtsTokenCount) and model", async () => {
    mockFetchJson({
      candidates: [
        {
          content: { parts: [{ text: '{"text":"story"}' }] },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: 12,
        candidatesTokenCount: 20,
        thoughtsTokenCount: 8,
        totalTokenCount: 40,
      },
    });

    const result = await client.generateContent({
      prompt: "hello",
      maxTokens: 100,
      temperature: 0.5,
      responseMimeType: "application/json",
    });

    expect(result).toEqual({
      text: '{"text":"story"}',
      finishReason: "STOP",
      usage: { inputTokens: 12, outputTokens: 28, totalTokens: 40 },
      model: config.gemini.model,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [
      string,
      { headers: Record<string, string>; body: string },
    ];
    expect(url).toBe(`${config.gemini.endpoint}/${config.gemini.model}:generateContent`);
    expect(init.headers.Authorization).toBe("Bearer test-access-token");
    const body = JSON.parse(init.body) as {
      contents: Array<{ parts: Array<{ text: string }> }>;
      generationConfig: Record<string, unknown>;
    };
    expect(body.contents[0].parts[0].text).toBe("hello");
    expect(body.generationConfig).toEqual({
      maxOutputTokens: 100,
      temperature: 0.5,
      responseMimeType: "application/json",
    });
  });

  it("returns zeros when usageMetadata is absent", async () => {
    mockFetchJson({
      candidates: [{ content: { parts: [{ text: "plain" }] }, finishReason: "STOP" }],
    });

    const result = await client.generateContent({ prompt: "hello" });

    expect(result.usage).toEqual({ inputTokens: 0, outputTokens: 0, totalTokens: 0 });
    expect(result.text).toBe("plain");
  });

  it("uses an explicit model override", async () => {
    mockFetchJson({
      candidates: [{ content: { parts: [{ text: "ok" }] }, finishReason: "STOP" }],
    });

    const result = await client.generateContent({
      prompt: "hi",
      model: "models/gemini-3.1-pro",
    });

    expect(result.model).toBe("models/gemini-3.1-pro");
    expect((fetchMock.mock.calls[0] as [string])[0]).toContain(
      "/models/gemini-3.1-pro:generateContent",
    );
  });

  it("throws GeminiEmptyResponseError on empty candidates or text", async () => {
    mockFetchJson({ candidates: [] });
    await expect(client.generateContent({ prompt: "x" })).rejects.toBeInstanceOf(
      GeminiEmptyResponseError,
    );

    mockFetchJson({ candidates: [{ content: { parts: [{ text: "   " }] } }] });
    await expect(client.generateContent({ prompt: "x" })).rejects.toBeInstanceOf(
      GeminiEmptyResponseError,
    );
  });

  it("throws GeminiTimeoutError when timeoutMs elapses", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(() => new Promise(() => {}));

    const promise = client.generateContent({ prompt: "slow", timeoutMs: 1000 });
    const assertion = expect(promise).rejects.toBeInstanceOf(GeminiTimeoutError);
    await vi.advanceTimersByTimeAsync(1001);
    await assertion;
  });

  it("throws a provider error on non-OK HTTP responses", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      text: async () => "boom",
    });

    await expect(client.generateContent({ prompt: "x" })).rejects.toThrow(/Gemini API failed: 500/);
  });

  it("generateText stays a thin wrapper returning the text", async () => {
    mockFetchJson({
      candidates: [{ content: { parts: [{ text: "wrapped" }] }, finishReason: "STOP" }],
    });

    await expect(client.generateText("hi", { maxTokens: 5 })).resolves.toBe("wrapped");
  });
});

describe("GeminiClient.healthCheck", () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it("reads the model's metadata and generates nothing", async () => {
    mockFetchJson({ name: "models/x" });

    await expect(new GeminiClient().healthCheck()).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${config.gemini.endpoint}/${config.gemini.model}`);
    expect(url).not.toContain("generateContent");
    expect(init.method).toBeUndefined();
    expect(init.headers.Authorization).toBe("Bearer test-access-token");
  });

  it("reports false when the lookup is refused", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403, statusText: "Forbidden" });

    await expect(new GeminiClient().healthCheck()).resolves.toBe(false);
  });
});

describe("GeminiClient authentication", () => {
  afterEach(() => {
    config.geminiApiKey = undefined;
  });

  const sentHeaders = () => fetchMock.mock.lastCall![1].headers as Record<string, string>;

  it.each([
    ["generation", () => new GeminiClient().generateText("hi")],
    ["the health check", () => new GeminiClient().healthCheck()],
  ])("sends the authorization key for %s, and no token", async (_name, call) => {
    config.geminiApiKey = "test-authorization-key";
    mockFetchJson({ candidates: [{ content: { parts: [{ text: "ok" }] } }] });

    await call();

    expect(sentHeaders()["x-goog-api-key"]).toBe("test-authorization-key");
    expect(sentHeaders().Authorization).toBeUndefined();
  });

  it("falls back to the service account token without a key", async () => {
    mockFetchJson({ candidates: [{ content: { parts: [{ text: "ok" }] } }] });

    await new GeminiClient().generateText("hi");

    expect(sentHeaders().Authorization).toBe("Bearer test-access-token");
  });
});
