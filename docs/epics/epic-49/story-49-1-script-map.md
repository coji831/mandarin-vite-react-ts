---
purpose: "Story 49-1 - generated simplified to traditional script map and the pure converter"
status: completed
last-verified: 2026-12-23
type: story
---

# Story 49-1: Script map and converter

**Status:** completed

## Requirement

**As a** learner, **I want** accurate traditional forms of the app's Chinese text, **so that** what I read is real traditional Chinese.

Owner of the work: frontend-engineer. Independent of 49-2. Decisions D1 to D6 in the [epic README](README.md#decisions) apply.

### Acceptance criteria

- [x] The generator is deterministic: two runs on the same inputs write identical output.
- [x] 爱→愛, 欢→歡, 发现→發現, 头发→頭髮 and 干净→乾淨; a standalone 发 is unchanged.
- [x] The 气 radical is unchanged while the word character 气 converts to 氣.
- [x] `canonical(traditional(w)) === w` for every HSK word and corpus glyph, and conversion is idempotent.
- [x] Every converted corpus glyph exists in the `content/seed/phase1/mmah-entries.json` data.
- [x] `content/seed/ATTRIBUTION.md` has a section for the script map (CC-CEDICT, CC BY-SA 4.0, share-alike).

### Rules

- Files: `scripts/generate-script-map.mjs`, `package.json`, `apps/frontend/src/shared/script/{convert.ts, scriptMap.generated.json, __tests__}`, `content/seed/ATTRIBUTION.md`.
- The generated map is committed and carries source and licence fields. No DB write.
- `convert.ts` is pure and `shared/` does not import `features/`.

## Verification

| Command                                                 | Result                                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run generate:script-map`                           | 2446 characters, 602 words, 3402 reverse characters, 25 radicals, 38 aliases             |
| `npx vitest run src/shared/script` (in `apps/frontend`) | 38 passed (AC cases, round trip, idempotency, stroke data, two identical generator runs) |
| `npm run format:check`                                  | pass                                                                                     |
| `npm run lint`                                          | 0 errors, 32 warnings                                                                    |
| `npm run lint:css --workspace=@mandarin/frontend`       | 0 errors, 6 warnings                                                                     |
| `npm run build`                                         | pass                                                                                     |
| `npm test`                                              | pass (frontend 2285, backend 3612, shared packages 206)                                  |

## Status

- Commits: one story commit
- Landed: `scripts/generate-script-map.mjs` (`npm run generate:script-map`), `scriptMap.generated.json`, `convert.ts`, its tests and the attribution section.
- Converter signatures: `toTraditional(text, map)`, `toRadical(text, map)`, `toCanonical(text, map)`. The map is an argument so that 49-3 can load it lazily.
- Refinement of D2: a traditional form that is itself used in simplified text is not mapped, because it cannot be converted back (着 to 著, 幺 to 么). A standalone 着 stays simplified; HSK words and chengyu containing it (接着 to 接著) convert through the word exceptions.
- Refinement of D8: `variant of` only entries do not make a character "simplified" (so 燉 converts back to 炖). `toCanonical` reverses the word exceptions first, then single characters.
- Review fix (D8): the generator also writes 38 input-only `aliases` (traditional to the simplified characters it may
  stand for, for the pairs of single-character CC-CEDICT entries that `reverseChars` cannot express), read by `toAnswer(typed, expected, map)`.
  Display conversion and `toCanonical` are unchanged.
- D3 re-measured: 602 word exceptions (the architect measured about 539).
- D5: 丬爿, 飞飛, 龟龜, 齐齊, 卤鹵 and 黾黽 are included as "like forms".
- Not done / limitations: the CC-CEDICT preferred forms are taken as they are (for example 叁 to 參).
