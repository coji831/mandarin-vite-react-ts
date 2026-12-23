---
purpose: Record the AI agent rehearsal of the VER-01 tutor check for story 48-12 (20 seeded prompts, goal-router and reader strings), with grades, verdict and P0/P1 findings.
status: active
last-verified: 2026-12-23
type: implementation
audience: agents
covers: content/seed/phase2/grammar-patterns.json (sampled examples); apps/frontend/src/features/goal-router constants and components; apps/frontend/src/features/readers components
tags: epic-48, story-48-12, ver-01, tutor-rehearsal
---

# VER-01 tutor rehearsal record (story 48-12)

**Agent rehearsal. Not a human tutor sign-off.** This record was produced by an AI reviewer acting as a rehearsal of the tutor check. No human tutor reviewed or signed these grades.

| Field  | Value                                                                                                     |
| ------ | --------------------------------------------------------------------------------------------------------- |
| Agent  | VER-01 tutor-rehearsal reviewer (Claude subagent, read-only)                                              |
| Model  | Haiku 5.5 (`claude-haiku-5-5`)                                                                            |
| Date   | 2026-12-23                                                                                                |
| Branch | `epic-48-release-readiness`                                                                               |
| Scope  | 20 learner prompts (HSK 1 and HSK 2) plus goal-router and reader learner-facing strings                   |
| Writes | This file only. No DB writes, no `db:seed`, no code or content edits, no external calls, no `.env` reads. |

## 1. Sample source and method

- **Source file:** `content/seed/phase2/grammar-patterns.json`. The learner-facing sentence field is `examples[0].chinese` (with `pinyin` and `english`). The file has no `prompt` field, so the example sentences serve as the prompts. Grep of `prompt` and `sentence` across `content/seed` found no other HSK-tagged prompt set.
- **Selection:** deterministic, not hand-picked. HSK 1 has 60 patterns, so every 6th pattern was taken (10 items). HSK 2 has 88 patterns, so the pattern at index `floor(i × 8.8)` was taken (10 items). Each item is the first example of its pattern.
- **Vocabulary level check:** each segment was looked up by simplified form in `content/seed/phase2/words.json` (`hskLevel`, lowest level across entries). A word that is absent from the list is treated as unverified.
- **Pinyin check:** tone sandhi was checked by hand for 一 and 不, and every syllable was checked against the Chinese.

## 2. Grades (1 = fails, 2 = usable with a fix, 3 = good)

Axes: **(a)** HSK-level alignment, **(b)** prompt quality, **(c)** content correctness (Chinese and pinyin).

| #   | Item id     | Chinese                  | Pinyin (as seeded)                      | (a) | (b) | (c)   | Reason                                                                                                                                                   |
| --- | ----------- | ------------------------ | --------------------------------------- | --- | --- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | gr_0001_ex1 | 我打人。                 | wǒ dǎ rén                               | 3   | 2   | 2     | All words L1. "I hit the person" is an odd, violent model sentence with no context; 打人 reads unnatural as a learner model.                             |
| 2   | gr_0010_ex1 | 我吃了。                 | wǒ chī le                               | 3   | 2   | 3     | All words L1. Bare 了 with no context, so "I have eaten" does not separate it from "I ate".                                                              |
| 3   | gr_0026_ex1 | 你在哪儿？               | nǐ zài nǎr                              | 3   | 3   | 3     | All words L1; clear question; natural.                                                                                                                   |
| 4   | gr_0032_ex1 | 你为什么不去？           | nǐ wèishénme bù qù                      | 2   | 3   | **1** | 为什么 is L2 in words.json although the pattern is tagged HSK 1. **不 before 去 (qù, 4th tone) must be bú; the seed shows bù.** Tone sandhi error.       |
| 5   | gr_0038_ex1 | 别忘了！                 | bié wàng le                             | 3   | 2   | 3     | No object or context, so the learner cannot tell what to forget.                                                                                         |
| 6   | gr_0044_ex1 | 他是我最好的朋友。       | tā shì wǒ zuì hǎo de péngyou            | 3   | 3   | 3     | All L1; natural; pinyin correct.                                                                                                                         |
| 7   | gr_0050_ex1 | 请给我一点儿水。         | qǐng gěi wǒ yīdiǎnr shuǐ                | 3   | 3   | **1** | **一 before 点 (diǎn, 3rd tone) is yì; the seed shows yī.** Tone sandhi error. Same pattern's sibling gr_0136 uses yìdiǎnr, so the seed is inconsistent. |
| 8   | gr_0056_ex1 | 我在家吃饭。             | wǒ zài jiā chī fàn                      | 3   | 3   | 3     | All L1; natural word order.                                                                                                                              |
| 9   | gr_0062_ex1 | 我想喝茶。               | wǒ xiǎng hē chá                         | 3   | 3   | 3     | All L1; natural; clear.                                                                                                                                  |
| 10  | gr_0068_ex1 | 我给你一本书。           | wǒ gěi nǐ yī běn shū                    | 3   | 3   | **1** | **一 before 本 (běn, 3rd tone) is yì; the seed shows yī.** Same systemic sandhi gap.                                                                     |
| 11  | gr_0003_ex1 | 这本书我看过。           | zhè běn shū wǒ kàn guò                  | 3   | 2   | 3     | Topic-comment fits HSK 2. The English gloss "This book, I have read." is literal and awkward.                                                            |
| 12  | gr_0074_ex1 | 我已经吃饭了。           | wǒ yǐjīng chīfàn le                     | 3   | 3   | 3     | 已经 is L2; natural; pinyin correct.                                                                                                                     |
| 13  | gr_0083_ex1 | 他一边吃饭一边看电视。   | tā yìbiān chīfàn yìbiān kàn diànshì     | 3   | 3   | 3     | Vocabulary L1–L2; sandhi 一边 correct (yìbiān).                                                                                                          |
| 14  | gr_0092_ex1 | 我一般七点起床。         | wǒ yìbān qī diǎn qǐchuáng               | 3   | 3   | 3     | 一般 is L2; sandhi yìbān correct; natural.                                                                                                               |
| 15  | gr_0101_ex1 | 我开一下窗户，可以吗？   | wǒ kāi yí xià chuānghu, kěyǐ ma         | 2   | 3   | 2     | 窗户 is L4 in words.json, above HSK 2 (gloss available). Pinyin line uses an ASCII comma and drops the question mark; tones are correct.                 |
| 16  | gr_0110_ex1 | 我知道他的名字。         | wǒ zhīdào tā de míngzi                  | 3   | 3   | 3     | All L1; natural; pinyin correct.                                                                                                                         |
| 17  | gr_0118_ex1 | 今天很冷，你要多穿衣服。 | jīntiān hěn lěng, nǐ yào duō chuān yīfu | 3   | 3   | 3     | All L1; natural; pinyin correct.                                                                                                                         |
| 18  | gr_0127_ex1 | 我们明年搬家。           | wǒmen míngnián bānjiā                   | 2   | 3   | 3     | 搬家 is L3 in words.json, one level above HSK 2. Natural and correct.                                                                                    |
| 19  | gr_0136_ex1 | 今天比昨天冷一点儿。     | jīntiān bǐ zuótiān lěng yìdiǎnr         | 3   | 3   | 3     | Correct sandhi yìdiǎnr; contrast with item 7.                                                                                                            |
| 20  | gr_0145_ex1 | 这个孩子多可爱啊！       | zhè ge háizi duō kě'ài a                | 3   | 3   | 3     | 多 + adj + 啊 fits HSK 2; natural; pinyin correct.                                                                                                       |

Grades of 3 are not given by default. Items 1, 2, 5, 11 and the three 1s are the strict calls.

## 3. Goal-router and reader learner-facing strings

Scope: strings shown to the learner in `apps/frontend/src/features/goal-router` (`constants/copy.ts`, `constants/steps.ts`, components). For UI copy, axis (a) means plain language for an English-speaking beginner (jargon scores lower), (b) means the label or instruction is clear, and (c) means the copy is accurate and matches behaviour with no developer-facing text. Reader strings were sampled from `apps/frontend/src/features/readers/components` (9 of the learner-visible strings, not the full set).

| Source                   | String (learner sees)                                                                                                         | (a) | (b) | (c) | Reason                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --- | --- | --- | ------------------------------------------------------------------------------- |
| goal-router steps.ts     | "Your main goal" / "Choose what you're working toward — changeable later."                                                    | 3   | 3   | 3   | Plain.                                                                          |
| goal-router steps.ts     | "What is your main goal?"                                                                                                     | 3   | 3   | 3   | Clear.                                                                          |
| goal-router steps.ts     | "Certification or academic — HSK exams, formal study"                                                                         | 2   | 3   | 3   | "Academic" and "HSK" assumed.                                                   |
| goal-router steps.ts     | "Not sure — start with Standard HSK, changeable later"                                                                        | 2   | 3   | 3   | "Standard HSK" never explained.                                                 |
| goal-router steps.ts     | Timeline question and options ("Within 3 months", "No fixed timeline")                                                        | 3   | 3   | 3   | Clear.                                                                          |
| goal-router steps.ts     | "About N hours of study a week."                                                                                              | 3   | 3   | 3   | Clear.                                                                          |
| goal-router steps.ts     | "Willing to handwrite the HSK subset"                                                                                         | 2   | 2   | 3   | "HSK subset" is unexplained.                                                    |
| goal-router steps.ts     | Step 4 title "Preview both loops, then choose"                                                                                | 2   | 2   | 3   | "Loops" is internal product vocabulary.                                         |
| goal-router steps.ts     | "Changeable later — re-run this router any time."                                                                             | 2   | 2   | 3   | "Router" is internal vocabulary.                                                |
| goal-router steps.ts     | "You chose not sure, so we started you on Standard HSK — changeable later."                                                   | 3   | 3   | 3   | Clear.                                                                          |
| goal-router steps.ts     | `PREVIEW_EMPTY_TITLE`: "Preview of both loops arrives with the loops"                                                         | 2   | 1   | 1   | **Developer or build-status copy shown to a learner.** Says nothing actionable. |
| goal-router steps.ts     | `PREVIEW_EMPTY_DESCRIPTION`: "The real sample appears when the study loops are built — nothing here is a placeholder."        | 2   | 1   | 1   | **Build-status copy.** Describes the codebase, not the learner's situation.     |
| goal-router steps.ts     | `PREVIEW_SLOT_EMPTY_DESCRIPTIONS` (Standard HSK and Fast Casual): "…arrives with the … loop — nothing here is a placeholder." | 2   | 1   | 1   | Same class as above.                                                            |
| goal-router steps.ts     | "Could not load the loop previews. Try again."                                                                                | 2   | 2   | 3   | "Loop" is internal vocabulary.                                                  |
| goal-router copy.ts      | "Take the tone gate"                                                                                                          | 2   | 2   | 3   | "Tone gate" unexplained.                                                        |
| goal-router copy.ts      | "Failed to save your track" / "Saved on this device — sign in to save your track"                                             | 2   | 3   | 3   | "Track" is abstract; the rest is clear.                                         |
| goal-router copy.ts      | "Start Standard HSK" (commit CTA)                                                                                             | 3   | 3   | 3   | Clear; matches the chosen track.                                                |
| goal-router              | "Choose one option to continue." / "Step N of 4"                                                                              | 3   | 3   | 3   | Clear.                                                                          |
| reader ReaderLibrary.tsx | "Generate HSK 2 passage"                                                                                                      | 3   | 3   | 3   | Clear; null-safe label verified in source.                                      |
| reader ReadingView.tsx   | "Finish reading" / aria "Leave this passage"                                                                                  | 3   | 3   | 3   | Clear.                                                                          |
| reader                   | "Correct. That is the character for this Pinyin."                                                                             | 3   | 2   | 3   | Awkward ("for this Pinyin").                                                    |
| reader                   | "Not that one. Pick another candidate and check again."                                                                       | 2   | 2   | 3   | "Candidate" is jargon.                                                          |
| reader                   | "No candidates for this character yet"                                                                                        | 2   | 2   | 3   | "Candidates" is jargon.                                                         |
| reader                   | "Failed to load passages. Please check your connection and try again."                                                        | 3   | 3   | 3   | Clear and actionable.                                                           |
| reader                   | "Could not load this word."                                                                                                   | 3   | 2   | 3   | No next step given.                                                             |

## 4. Pass count and verdict

- **Items at 2 or more on all three axes: 17 of 20 (85%).**
- Items failing: 4 (gr_0032_ex1), 7 (gr_0050_ex1), 10 (gr_0068_ex1). Each fails on axis (c) because of tone sandhi.
- **Threshold: at least 90%, which is 18 of 20.**
- **Verdict: FAIL (17 of 20, below 18).**

**Sensitivity note.** The verdict rests on the sandhi grades. The seed writes 一 and 不 in their citation tones (`yī běn`, `yī diǎnr`, `bù qù`). This is systemic: `grammar-patterns.json` has 4 instances of 一 before a 3rd tone and 7 of 不 before a 4th tone. I graded these as 1 because the app teaches tones and learners copy the pinyin shown. If the project explicitly accepts citation-tone pinyin for these cases, these three items become 2, the count becomes 20 of 20, and the verdict changes to PASS. That decision belongs to the human tutor and the content owner, not to this rehearsal.

## 5. P0 and P1 findings

| ID  | Severity | Finding                                                                                                                                                                       | Location                                                                                                                                                                                                                             | Suggested direction (not applied)                                                    |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| F1  | P1       | Tone sandhi pinyin errors on learner-visible items: `bù qù` should be `bú qù`; `yī diǎnr` and `yī běn` should be `yì diǎnr` and `yì běn`. Systemic in the seed (4 + 7 lines). | `content/seed/phase2/grammar-patterns.json`, items gr_0032_ex1, gr_0050_ex1, gr_0068_ex1 (plus other instances)                                                                                                                      | Owner decides on a sandhi convention; correct the seed and reseed. Not changed here. |
| F2  | P1       | Developer or build-status copy shown to learners when a loop preview is empty ("arrives with the loops", "when the study loops are built", "nothing here is a placeholder").  | `apps/frontend/src/features/goal-router/constants/steps.ts` (`PREVIEW_EMPTY_TITLE`, `PREVIEW_EMPTY_DESCRIPTION`, `PREVIEW_SLOT_EMPTY_DESCRIPTIONS`); reachable when a provider slot is null, rendered by `GoalRouterPreviewStep.tsx` | Replace with learner-facing copy in a copy change; not changed here.                 |

Not P0 or P1 (noted for the tutor):

- **P2 level tags:** 为什么 is tagged HSK 1 in the pattern but is L2 in words.json (gr_0032). 窗户 is L4 and 搬家 is L3 in HSK 2 items (gr_0101, gr_0127). Borderline for "wrong-level content"; the tutor should decide.
- **P2 jargon in learner copy:** "loop", "router", "track", "candidate", "tone gate", "HSK subset" (section 3).
- **P2 content quality:** gr_0001 (打人, odd model sentence), gr_0010 and gr_0038 (no context), gr_0003 (literal gloss), gr_0101 (ASCII comma and no question mark in the pinyin line).
- **No P0 found.** Nothing blocks the rehearsal.

## 6. Limits of this rehearsal

- It reads seed and source files only. It did not run the dev server or the app. It does not exercise the live reader or the router flow.
- Vocabulary levels come from `words.json`. The reviewer's knowledge of the HSK standard was used only for sandhi, and it is not a substitute for the official HSK list.
- Reader coverage is a sample of 9 strings, not the full learner-facing set.
- This is an AI rehearsal grade. A human tutor must still sign off before the VER-01 check counts for the story.
