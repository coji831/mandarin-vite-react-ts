/**
 * Gemini API Client
 * Low-level client for Google Gemini API text generation.
 * Infrastructure layer - handles authentication and HTTP requests only.
 * Business logic (prompts, parsing, caching) belongs in core/services/.
 */

import { JWT } from "google-auth-library";
import fetch from "node-fetch";
import { config } from "../../config/index.js";
import { createLogger } from "../../utils/logger.js";

const logger = createLogger("GeminiAPI");

// ── Gemini API response types ──────────────────────────────────────────────

interface GeminiPart {
  text: string;
}

interface GeminiContent {
  parts: GeminiPart[];
}

interface GeminiCandidate {
  content: GeminiContent;
  finishReason?: string;
  safetyRatings?: Record<string, unknown>[];
}

/** Gemini `usageMetadata` block (Epic 34 / Story 34-4, P7). */
export interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
  cachedContentTokenCount?: number;
  thoughtsTokenCount?: number;
}

interface GeminiGenerateContentResponse {
  candidates?: GeminiCandidate[];
  promptFeedback?: Record<string, unknown>;
  usageMetadata?: GeminiUsageMetadata;
  modelVersion?: string;
}

/** Token usage parsed from `usageMetadata` (missing metadata → zeros). */
export interface GeminiTokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface GeminiGenerateContentRequest {
  prompt: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  /** `"application/json"` for structured outputs (no JSON-Schema in v1). */
  responseMimeType?: string;
  timeoutMs?: number;
}

export interface GeminiGenerateContentResult {
  text: string;
  finishReason: string | null;
  usage: GeminiTokenUsage;
  model: string;
}

/** Raised when a `generateContent` request exceeds its `timeoutMs`. */
export class GeminiTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Gemini API request timed out after ${timeoutMs}ms`);
    this.name = "GeminiTimeoutError";
  }
}

/** Raised when Gemini returns no candidates / no text. */
export class GeminiEmptyResponseError extends Error {
  constructor(message = "Gemini API response missing expected text content") {
    super(message);
    this.name = "GeminiEmptyResponseError";
  }
}

/**
 * Parse Gemini `usageMetadata` (P7): `inputTokens = promptTokenCount ?? 0`;
 * `outputTokens = (candidatesTokenCount ?? 0) + (thoughtsTokenCount ?? 0)`;
 * missing metadata → zeros.
 */
export function parseGeminiUsage(usage?: GeminiUsageMetadata): GeminiTokenUsage {
  if (!usage) {
    return { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
  }
  const inputTokens = usage.promptTokenCount ?? 0;
  const outputTokens = (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
  const totalTokens = usage.totalTokenCount ?? inputTokens + outputTokens;
  return { inputTokens, outputTokens, totalTokens };
}

/**
 * Low-level client for the Google Gemini API.
 */
export class GeminiClient {
  private jwtClient: JWT | null = null;

  /**
   * Initialize or return cached JWT client for Gemini API authentication.
   */
  private async getAuthenticatedClient(): Promise<JWT> {
    if (this.jwtClient) return this.jwtClient;

    const credentials = config.geminiCredentials;

    if (!credentials?.client_email || !credentials?.private_key) {
      throw new Error("Missing or invalid GEMINI_API_CREDENTIALS_RAW");
    }

    this.jwtClient = new JWT({
      email: credentials.client_email as string,
      key: credentials.private_key as string,
      scopes: ["https://www.googleapis.com/auth/generative-language"],
    });

    return this.jwtClient;
  }

  /**
   * Headers that authenticate a Gemini call. Google refuses service-account access tokens on newer
   * projects, so an authorization key (`GEMINI_API_KEY`) is used when set; the token otherwise.
   */
  private async authHeaders(): Promise<Record<string, string>> {
    if (config.geminiApiKey) return { "x-goog-api-key": config.geminiApiKey };
    const client = await this.getAuthenticatedClient();
    const accessToken = await client.getAccessToken();
    return { Authorization: `Bearer ${accessToken.token}` };
  }

  /**
   * Generate content using Gemini API (Epic 34 / Story 34-4). Returns the
   * extracted text, finish reason, parsed `usageMetadata` usage and the model
   * that answered. Throws on provider error / timeout / empty candidates.
   */
  async generateContent(
    request: GeminiGenerateContentRequest,
  ): Promise<GeminiGenerateContentResult> {
    const {
      prompt,
      model = config.gemini.model,
      maxTokens,
      temperature,
      responseMimeType,
      timeoutMs,
    } = request;

    const headers = await this.authHeaders();

    const endpoint = `${config.gemini.endpoint}/${model}:generateContent`;

    logger.info(`Calling Gemini API: ${model} at ${endpoint}`);

    const requestBody: Record<string, unknown> = {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    };

    const generationConfig: Record<string, unknown> = {};
    if (maxTokens) generationConfig.maxOutputTokens = maxTokens;
    if (temperature !== undefined) generationConfig.temperature = temperature;
    if (responseMimeType) generationConfig.responseMimeType = responseMimeType;
    if (Object.keys(generationConfig).length > 0) {
      requestBody.generationConfig = generationConfig;
    }

    const fetchPromise = (async (): Promise<GeminiGenerateContentResult> => {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error(`Gemini API error: ${response.status} - ${errorText}`, new Error(errorText));
        throw new Error(`Gemini API failed: ${response.status} ${response.statusText}`);
      }

      const responseText = await response.text();

      if (!responseText?.trim()) {
        throw new Error("Gemini API returned empty response");
      }

      let data: GeminiGenerateContentResponse;
      try {
        data = JSON.parse(responseText) as GeminiGenerateContentResponse;
      } catch (error) {
        logger.error(
          `Failed to parse Gemini response: ${responseText.substring(0, 200)}`,
          error as Error,
        );
        throw new Error(`Invalid JSON from Gemini API: ${(error as Error).message}`);
      }

      const candidates = data?.candidates;
      if (!candidates || candidates.length === 0) {
        throw new GeminiEmptyResponseError("Gemini API returned no candidates");
      }

      const candidate = candidates[0];
      const generatedText = candidate?.content?.parts?.[0]?.text;
      if (typeof generatedText !== "string" || generatedText.trim().length === 0) {
        throw new GeminiEmptyResponseError();
      }

      const usage = parseGeminiUsage(data.usageMetadata);
      logger.info(`Generated ${generatedText.length} characters from Gemini API`);

      return {
        text: generatedText,
        finishReason: candidate.finishReason ?? null,
        usage,
        model,
      };
    })();

    if (timeoutMs === undefined) {
      return fetchPromise;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fetchPromise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new GeminiTimeoutError(timeoutMs)), timeoutMs);
        }),
      ]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  /**
   * Generate text using Gemini API (thin wrapper over `generateContent` so
   * `GeminiService` / `healthCheck` keep their string-returning contract).
   */
  async generateText(
    prompt: string,
    options: { model?: string; maxTokens?: number; temperature?: number } = {},
  ): Promise<string> {
    const result = await this.generateContent({
      prompt,
      model: options.model,
      maxTokens: options.maxTokens,
      temperature: options.temperature,
    });
    return result.text;
  }

  /**
   * Health check for Gemini API connectivity. Reads the configured model's metadata: it proves the
   * credentials and the model without generating text, so it uses no tokens. A fault that affects
   * only generation is not detected here.
   * @returns True if API is accessible
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${config.gemini.endpoint}/${config.gemini.model}`, {
        headers: await this.authHeaders(),
      });
      if (!response.ok) {
        throw new Error(`Gemini API failed: ${response.status} ${response.statusText}`);
      }
      return true;
    } catch (error) {
      logger.error(`Gemini health check failed: ${(error as Error).message}`, error as Error);
      return false;
    }
  }
}
