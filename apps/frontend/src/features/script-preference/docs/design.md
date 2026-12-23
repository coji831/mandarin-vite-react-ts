---
purpose: Design doc for the simplified / traditional display preference — settings card, identity sync and where conversion applies
status: active
last-verified: 2026-12-23
type: design
---

# Script Preference Design

## Overview

A learner chooses simplified or traditional characters. The choice changes painted text only. Decisions
D1 to D11 and the settings card design note are in the [Epic 49 pack](../../../../../../docs/epics/epic-49/README.md).

## Parts

| Part                                  | Role                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `components/ScriptPreferenceCard`     | The "Characters" card on `/settings`                                          |
| `components/ScriptPreferenceCardView` | Presentational card with every state                                          |
| `components/ScriptPreferenceSync`     | Hands the signed-in identity to the store on every route                      |
| `hooks/useScriptPreference`           | Card state and actions, including offline                                     |
| `shared/store/scriptStore`            | Choice, lazy map, server save for registered learners                         |
| `shared/hooks/useHanzi`               | `text`, `radical`, `canonical`, `answer` and `lang`                           |
| `shared/script`                       | Pure converter and generated map ([README](../../../shared/script/README.md)) |

## Rules for a surface

- Paint Chinese through `useHanzi()` and put `lang` on Chinese-only elements.
- Ids, keys, URLs, hub requests, API bodies, audio, grading and stored data stay simplified.
- Writing practice and the stroke player stay simplified.
- Typed input goes through `canonical()` before it is looked up, and through `answer()` when it is graded against a
  known expected answer.
- A failed map chunk is retried by a page reload, because browsers cache a failed dynamic `import()`.
