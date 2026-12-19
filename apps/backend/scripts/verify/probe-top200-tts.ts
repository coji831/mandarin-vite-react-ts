/**
 * @file apps/backend/scripts/verify/probe-top200-tts.ts
 * @description Epic 38 / Story 38-6 — owner-run, OPT-IN live-synthesis probe for
 * the Top-200 casual-spoken words. Posts each word to a running backend's
 * `POST /v1/tts` and reports how many resolve to a signed audio URL.
 *
 * NOT part of CI: this synthesizes (and bills) up to 200 real TTS assets. CI keeps
 * the mocked path in `modules/audio/services/__tests__/top200-audio-check.test.ts`.
 *
 * Run (explicit opt-in required):
 *   cd apps/backend
 *   TTS_PROBE_LIVE=1 TTS_PROBE_BASE_URL=http://localhost:3001/api npx tsx scripts/verify/probe-top200-tts.ts
 *
 * Exit 0 when 200/200 resolve; 1 on any failure; 2 when the opt-in is absent.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROUTE_PATTERNS } from "@mandarin/shared-constants";
import { scriptLogger } from "../logger.js";

const log = scriptLogger("probe-top200-tts");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(__dirname, "../../../../content/seed/phase2");

interface WordRow {
  id: string;
  simplified: string;
}

async function main(): Promise<number> {
  if (process.env.TTS_PROBE_LIVE !== "1") {
    log.warn("Skipped: set TTS_PROBE_LIVE=1 to run the live TTS probe (billable)");
    return 2;
  }
  const baseUrl = process.env.TTS_PROBE_BASE_URL ?? "http://localhost:3001/api";
  const words: WordRow[] = JSON.parse(fs.readFileSync(path.join(CONTENT, "words.json"), "utf-8"));
  const tags: { casualSpokenRank: Array<{ wordId: string; rank: number }> } = JSON.parse(
    fs.readFileSync(path.join(CONTENT, "word-tags.json"), "utf-8"),
  );
  const textById = new Map(words.map((row) => [row.id, row.simplified]));

  const unresolved: string[] = [];
  for (const { wordId } of tags.casualSpokenRank) {
    const text = textById.get(wordId) ?? "";
    try {
      const response = await fetch(`${baseUrl}${ROUTE_PATTERNS.ttsAudio}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const body = (await response.json()) as { audioUrl?: string };
      if (!response.ok || !body.audioUrl) unresolved.push(text);
    } catch {
      unresolved.push(text);
    }
  }

  const total = tags.casualSpokenRank.length;
  log.info(`Top-200 live probe: ${total - unresolved.length}/${total} resolved`);
  if (unresolved.length > 0) log.error(`Failed to resolve audio for: ${unresolved.join(" ")}`);
  return unresolved.length === 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    log.error("Failed to run Top-200 TTS probe", err);
    process.exit(1);
  },
);
