/**
 * @file apps/backend/src/modules/ai/schemas/ai-call-log-entry.schema.ts
 * @description Strict Zod validation for the single `AICallLog` write path
 *   (Epic 34 / Story 34-3). Unknown keys are rejected (`.strict()`), and a
 *   recursive PII denylist rejects audio / identity leaks at any depth. The
 *   only free-text columns are `promptText` / `responseText` (payload tier).
 */

import { z } from "zod";
import { AI_FEATURES } from "@mandarin/shared-types";
import { AI_TASKS } from "../types/ai-tasks.js";
import {
  AI_CALL_LOG_PROVIDERS,
  AI_ERROR_CODES,
  type AICallLogEntry,
  type AICallLogRecord,
} from "../types/ai-call-log.js";

const optionalNullableNonEmptyString = z.string().min(1).nullable().optional();
const nonNegativeInt = z.number().int().min(0);

export const aiCallLogEntrySchema = z
  .object({
    surface: z.enum(AI_FEATURES),
    task: z.enum(AI_TASKS),
    userId: optionalNullableNonEmptyString,
    guestKey: optionalNullableNonEmptyString,
    provider: z.enum(AI_CALL_LOG_PROVIDERS),
    model: optionalNullableNonEmptyString,
    promptId: z.string().min(1),
    promptVersion: z.string().min(1),
    inputTokens: nonNegativeInt.optional(),
    outputTokens: nonNegativeInt.optional(),
    latencyMs: nonNegativeInt,
    schemaValid: z.boolean(),
    fallback: z.boolean(),
    ok: z.boolean(),
    errorCode: z.enum(AI_ERROR_CODES).nullable().optional(),
    costMicros: nonNegativeInt.optional(),
    attempts: z.number().int().min(0).optional(),
    promptText: z.string().nullable().optional(),
    responseText: z.string().nullable().optional(),
    requestId: optionalNullableNonEmptyString,
  })
  .strict();

// ─── Recursive PII denylist (no audio, no raw identity) ────────────────────
//
// Keys are compared after normalization (lowercase, `_`/`-`/whitespace
// stripped). A key is rejected when its normalized form EQUALS or ENDS WITH a
// denylisted token. The legitimate payload columns (`promptText`,
// `responseText`) and token-count columns are intentionally NOT denylisted —
// the schema's `.strict()` rejects any undeclared key (e.g. `audioBase64`).
const AI_CALL_LOG_PII_KEY_DENYLIST = [
  "audio",
  "audiobase64",
  "audiobuffer",
  "email",
  "password",
  "passwordhash",
  "displayname",
  "phone",
  "phonenumber",
  "deviceid",
  "fingerprint",
  "ip",
  "ipaddress",
  "useragent",
  "cookie",
] as const;

const PII_KEY_DENYLIST_SET: ReadonlySet<string> = new Set<string>(AI_CALL_LOG_PII_KEY_DENYLIST);

function normalizeAICallLogKey(key: string): string {
  return key.toLowerCase().replace(/[_\-\s]/g, "");
}

function isAICallLogPiiKey(key: string): boolean {
  const normalized = normalizeAICallLogKey(key);
  if (PII_KEY_DENYLIST_SET.has(normalized)) return true;
  return AI_CALL_LOG_PII_KEY_DENYLIST.some((token) => normalized.endsWith(token));
}

type PiiPath = Array<string | number>;

function collectPiiPaths(
  value: unknown,
  basePath: PiiPath = [],
  seen: Set<object> = new Set<object>(),
): PiiPath[] {
  if (value === null || typeof value !== "object") return [];
  if (seen.has(value)) return [];
  seen.add(value);

  const paths: PiiPath[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      paths.push(...collectPiiPaths(item, [...basePath, index], seen));
    });
    return paths;
  }

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = [...basePath, key];
    if (isAICallLogPiiKey(key)) {
      paths.push(path);
    }
    paths.push(...collectPiiPaths(child, path, seen));
  }
  return paths;
}

export type AICallLogEntryParseResult =
  { success: true; data: AICallLogRecord } | { success: false; error: z.ZodError };

/** Validate an untrusted entry: PII walk first, then the strict schema. */
export function parseAICallLogEntry(input: unknown): AICallLogEntryParseResult {
  const piiPaths = collectPiiPaths(input);
  if (piiPaths.length > 0) {
    return {
      success: false,
      error: new z.ZodError(
        piiPaths.map((path) => ({
          code: z.ZodIssueCode.custom,
          path,
          message: `PII key is not allowed on AICallLog: ${path.join(".")}`,
        })),
      ),
    };
  }

  const parsed = aiCallLogEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const entry = parsed.data;
  return {
    success: true,
    data: {
      surface: entry.surface,
      task: entry.task,
      userId: entry.userId ?? null,
      guestKey: entry.guestKey ?? null,
      provider: entry.provider,
      model: entry.model ?? null,
      promptId: entry.promptId,
      promptVersion: entry.promptVersion,
      inputTokens: entry.inputTokens ?? 0,
      outputTokens: entry.outputTokens ?? 0,
      latencyMs: entry.latencyMs,
      schemaValid: entry.schemaValid,
      fallback: entry.fallback,
      ok: entry.ok,
      errorCode: entry.errorCode ?? null,
      costMicros: entry.costMicros ?? 0,
      attempts: entry.attempts ?? 1,
      promptText: entry.promptText ?? null,
      responseText: entry.responseText ?? null,
      requestId: entry.requestId ?? null,
    },
  };
}

// Contract check: the schema's input type must accept the public entry type.
type Expect<T extends true> = T;
type IsAssignable<A, B> = [A] extends [B] ? true : never;
export type AICallLogEntrySchemaContractCheck = [
  Expect<IsAssignable<AICallLogEntry, z.input<typeof aiCallLogEntrySchema>>>,
];
