/**
 * @file apps/backend/src/modules/speech-scoring/nest/scoring-request.ts
 * @description Shared multipart parsing helpers for the two scoring POST
 * routes (Epic 31 — `POST /v1/speaking/attempts` and
 * `POST /v1/tone-gate/attempts`). Validation lives here so both controllers
 * reject invalid input identically before any scoring call.
 */
import type { Request } from "express";
import type { ToneF0Sample } from "@mandarin/shared-types";
import type { EphemeralAudio } from "../types/index.js";

/** Multer in-memory file shape (no `@types/multer` dependency). */
export interface UploadedAudioFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

/** Maximum uploaded audio size — held in memory only (F-02). */
export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

export interface ParsedScoringFields {
  drillId: string;
  drillIndex: number;
  totalDrills: number;
  durationMs: number;
  f0: ToneF0Sample[];
  audio: EphemeralAudio;
  idempotencyKey: string;
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseNonNegativeInteger(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function parsePositiveInteger(raw: unknown): number | null {
  const value = parseNonNegativeInteger(raw);
  return value !== null && value >= 1 ? value : null;
}

export function parseNonNegativeNumber(raw: unknown): number | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function parseF0Samples(raw: unknown): ToneF0Sample[] | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const samples: ToneF0Sample[] = [];
  for (const item of parsed) {
    if (!isPlainRecord(item)) return null;
    const { tMs, hz } = item;
    if (typeof tMs !== "number" || !Number.isFinite(tMs)) return null;
    if (hz !== null && (typeof hz !== "number" || !Number.isFinite(hz))) return null;
    samples.push({ tMs, hz });
  }
  return samples;
}

/** Parse the fields shared by both scoring POSTs. Returns null on any invalid input. */
export function parseScoringFields(
  body: unknown,
  file: UploadedAudioFile | undefined,
  req: Request,
): ParsedScoringFields | null {
  const fields = isPlainRecord(body) ? body : {};

  const drillId = typeof fields.drillId === "string" ? fields.drillId.trim() : "";
  if (drillId.length === 0) return null;

  const drillIndex = parseNonNegativeInteger(fields.drillIndex);
  if (drillIndex === null) return null;

  const totalDrills = parsePositiveInteger(fields.totalDrills);
  if (totalDrills === null) return null;

  const durationMs = parseNonNegativeNumber(fields.durationMs);
  if (durationMs === null) return null;

  const f0 = parseF0Samples(fields.f0);
  if (f0 === null) return null;

  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) return null;

  const rawIdempotencyKey = req.headers["idempotency-key"];
  const idempotencyKey = typeof rawIdempotencyKey === "string" ? rawIdempotencyKey.trim() : "";
  if (idempotencyKey.length === 0) return null;

  return {
    drillId,
    drillIndex,
    totalDrills,
    durationMs,
    f0,
    audio: {
      buffer: file.buffer,
      mimeType: file.mimetype || "application/octet-stream",
      filename: file.originalname || "take.webm",
    },
    idempotencyKey,
  };
}
