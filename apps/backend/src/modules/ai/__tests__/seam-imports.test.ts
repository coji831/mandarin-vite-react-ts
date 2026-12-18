/**
 * @file apps/backend/src/modules/ai/__tests__/seam-imports.test.ts
 * @description Seam-import guard (Epic 34 / Story 34-6 — inverts the 34-4
 * assertion): mnemonics, quiz feedback and passage generation run through
 * `IAIGateway` + the prompt registry and no longer reference `GeminiService`.
 * `GeminiService` stays for `GeminiHealthMonitor` only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");

const SEAM_DIRS = ["modules/mnemonics", "modules/quiz", "modules/readers"];
const SEAM_FILES = [
  "modules/mnemonics/services/MnemonicsService.ts",
  "modules/quiz/nest/quiz-nest.controller.ts",
  "modules/readers/services/PassageGenerationService.ts",
];

function listProductionSources(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listProductionSources(full));
      continue;
    }
    if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      files.push(full);
    }
  }
  return files;
}

describe("AI seam imports (Story 34-6 — inverted from 34-4)", () => {
  it("no production source in mnemonics/quiz/readers references GeminiService", () => {
    const offenders: string[] = [];
    for (const dir of SEAM_DIRS) {
      for (const file of listProductionSources(path.join(SRC_ROOT, dir))) {
        const source = fs
          .readFileSync(file, "utf-8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/(^|[^:])\/\/.*$/gm, "$1");
        if (source.includes("GeminiService")) {
          offenders.push(path.relative(SRC_ROOT, file).split(path.sep).join("/"));
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it.each(SEAM_FILES)(
    "%s uses the AI module contract (IAI gateway/quota/prompts)",
    (relativePath) => {
      const source = fs.readFileSync(path.join(SRC_ROOT, relativePath), "utf-8");
      expect(source).toContain("../../ai/index.js");
    },
  );

  it("GeminiService stays referenced by the Gemini health monitor only", () => {
    const monitor = fs.readFileSync(
      path.join(SRC_ROOT, "modules/health/services/gemini-health.monitor.ts"),
      "utf-8",
    );
    expect(monitor).toContain("GeminiService");
  });

  it("imports GeminiService only from the shared provider and health-module wiring", () => {
    const allowed = ["nest/shared/shared.module.ts", "modules/health/nest/health.module.ts"];
    const importers = listProductionSources(SRC_ROOT)
      .filter((file) => {
        const source = fs
          .readFileSync(file, "utf-8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/(^|[^:])\/\/.*$/gm, "$1");
        return /\bfrom\s+["'][^"']*GeminiService(?:\.js)?["']/.test(source);
      })
      .map((file) => path.relative(SRC_ROOT, file).split(path.sep).join("/"))
      .sort();

    const unexpected = importers.filter((file) => !allowed.includes(file));
    expect(unexpected).toEqual([]);
  });
});
