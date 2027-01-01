/**
 * @file strokeData.ts
 * @description The one loader of a character's stroke data, used by the stroke player and the writing quiz.
 */
const STROKE_DATA_URL = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1";

/** Rejects when the character has no stroke data or the download fails. */
export async function loadStrokeData<T = unknown>(character: string): Promise<T> {
  const response = await fetch(`${STROKE_DATA_URL}/${character}.json`);
  if (!response.ok) throw new Error(`Failed to load stroke data: HTTP ${response.status}`);
  return (await response.json()) as T;
}
