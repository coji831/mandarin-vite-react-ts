/**
 * @file apps/backend/src/modules/speaking-guardrail/__tests__/speaking-words.test.ts
 * @description `SpeakingGuardrailService.markWords` with a mocked repository (Epic 56 / Story 56-2).
 */
import { describe, it, expect, vi } from "vitest";
import { SPEAKING_PHRASE_PROMPTS } from "@mandarin/shared-constants";
import { SpeakingGuardrailService } from "../services/SpeakingGuardrailService.js";

const prompt = SPEAKING_PHRASE_PROMPTS[0];
const NOW = new Date("2027-01-01T10:00:00.000Z");

function build(existing: string[]) {
  const repository = {
    findExistingWordIds: vi.fn().mockResolvedValue(existing),
    markWords: vi.fn().mockResolvedValue(undefined),
  };
  const service = new SpeakingGuardrailService(repository as never, {} as never, () => NOW);
  return { repository, service };
}

describe("SpeakingGuardrailService.markWords", () => {
  it("skips ids missing from the database and keeps the prompt's order", async () => {
    const [first, , third] = prompt.wordIds;
    const { repository, service } = build([third, first]);
    const result = await service.markWords("u1", { prompt, action: "said" });
    expect(repository.findExistingWordIds).toHaveBeenCalledWith(prompt.wordIds);
    expect(repository.markWords).toHaveBeenCalledWith("u1", [first, third], "said", NOW);
    expect(result).toEqual({ promptId: prompt.id, action: "said", wordIds: [first, third] });
  });

  it("writes nothing when no word exists", async () => {
    const { repository, service } = build([]);
    const result = await service.markWords("u1", { prompt, action: "heard" });
    expect(repository.markWords).not.toHaveBeenCalled();
    expect(result.wordIds).toEqual([]);
  });
});
