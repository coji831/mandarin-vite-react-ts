/**
 * @file apps/backend/src/modules/ai/__tests__/seam-imports.test.ts
 * @description Seam-import guard (Epic 34 / Story 34-4): until Story 34-6
 * rewires them, the three existing AI seams still reference `GeminiService`
 * directly. Story 34-6 inverts this assertion.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../..");
const SRC_ROOT = path.join(BACKEND_ROOT, "src");

const SEAM_FILES = [
  "modules/mnemonics/services/MnemonicsService.ts",
  "modules/quiz/nest/quiz-nest.controller.ts",
  "modules/readers/services/PassageGenerationService.ts",
];

describe("existing AI seams still reference GeminiService (Story 34-4, inverted in 34-6)", () => {
  it.each(SEAM_FILES)("%s imports/references GeminiService", (relativePath) => {
    const source = fs.readFileSync(path.join(SRC_ROOT, relativePath), "utf-8");
    expect(source).toContain("GeminiService");
  });

  it("imports GeminiService only from the health wiring and legacy allowed sites", () => {
    const allowed = [
      "nest/shared/shared.module.ts",
      "modules/health/nest/health.module.ts",
      // Legacy seams — rewired to IAIGateway in Story 34-6:
      "modules/mnemonics/nest/mnemonics.module.ts",
      "modules/mnemonics/services/MnemonicsService.ts",
      "modules/quiz/nest/quiz-nest.controller.ts",
      "modules/readers/nest/readers.module.ts",
      "modules/readers/services/PassageGenerationService.ts",
    ];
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
