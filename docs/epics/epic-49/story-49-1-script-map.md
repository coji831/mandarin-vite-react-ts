---
purpose: "Story 49-1 - generated simplified to traditional script map and the pure converter"
status: planned
last-verified: 2026-12-23
type: story
---

# Story 49-1: Script map and converter

**Status:** planned

## Requirement

**As a** learner, **I want** accurate traditional forms of the app's Chinese text, **so that** what I read is real traditional Chinese.

Owner of the work: frontend-engineer. Independent of 49-2. Decisions D1 to D6 in the [epic README](README.md#decisions) apply.

### Acceptance criteria

- [ ] The generator is deterministic: two runs on the same inputs write identical output.
- [ ] 爱→愛, 欢→歡, 发现→發現, 头发→頭髮 and 干净→乾淨; a standalone 发 is unchanged.
- [ ] The 气 radical is unchanged while the word character 气 converts to 氣.
- [ ] `canonical(traditional(w)) === w` for every HSK word and corpus glyph, and conversion is idempotent.
- [ ] Every converted corpus glyph exists in the `content/seed/phase1/mmah-entries.json` data.
- [ ] `content/seed/ATTRIBUTION.md` has a section for the script map (CC-CEDICT, CC BY-SA 4.0, share-alike).

### Rules

- Files: `scripts/generate-script-map.mjs`, `package.json`, `apps/frontend/src/shared/script/{convert.ts, scriptMap.generated.json, __tests__}`, `content/seed/ATTRIBUTION.md`.
- The generated map is committed and carries source and licence fields. No DB write.
- `convert.ts` is pure and `shared/` does not import `features/`.

## Verification

| Command         | Result  |
| --------------- | ------- |
| `npm test`      | not run |
| `npm run build` | not run |

## Status

- Commits: none yet
- Not done / limitations: none recorded
