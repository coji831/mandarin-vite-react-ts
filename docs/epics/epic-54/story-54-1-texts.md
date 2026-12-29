# Story 54-1: Reading texts with translations

**Status:** completed except the owner-read AC (open until the owner reads the 12 new texts)

## Requirement

**As a** learner, **I want** short everyday texts with their meaning, **so that** reading is worth doing.

Source: `content/seed/phase2/demo-passages.json` (the file the seed reads; it carries the passage ids). The six
original texts are one per level; `content/seed/phase1/demo-passages.json` is unchanged. Seeded by
`apps/backend/prisma/seed.ts`.

### Acceptance criteria

- [x] 12 new texts (6 at HSK 1, 6 at HSK 2), 3-8 sentences, everyday situations (tea shop, weekend plan, a message, a notice), appended after the existing six.
- [x] Each sentence of all 18 has `translation`; the seed keeps the field and a second run writes nothing.
- [x] A test fails when a sentence has no translation, or a word of an HSK 1-2 text has no dictionary entry.
- [ ] The owner reads the new Chinese and English before the story closes.
- [x] `GET /v1/readers/passages/:id` returns each sentence's `translation` (the segmenter's enrichment dropped it); a backend test and the shared type cover it.

### Rules

- Append only: `passageIndex` is the array position and `(hskLevel, passageIndex)` is unique.
- Words above the text's level are allowed only for names; list any in the story status.
- Stored `knownWordRatio` (always 1.0) is not shown anywhere.

## The 12 new texts (for owner review)

HSK 1 (passageIndex 6-11):

1. 茶店 — 你好！你喝茶吗？ / 我喝茶，你呢？ / 我也喝茶。 / 这个茶多少钱？ / 十块钱一杯。
   EN: Hello! Do you drink tea? / I drink tea. What about you? / I drink tea too. / How much is this tea? / Ten kuai a cup.
2. 周末 — 今天是星期六。 / 我想在家看书。 / 你来吗？ / 我们明天早上一起吃饭。 / 好，明天见！
   EN: Today is Saturday. / I want to stay home and read. / Are you coming? / We will eat together tomorrow morning. / OK, see you tomorrow!
3. 小红的短信 — 我是小红。 / 我今天在家。 / 你下午来我家吗？ / 我们一起吃饭。 / 谢谢你！
   EN: I am Xiao Hong. / I am at home today. / Will you come to my home this afternoon? / We will eat together. / Thank you!
4. 学校通知 — 明天没有课。 / 请你们下午三点来学校。 / 这里不能吃东西。 / 谢谢你们！
   EN: There is no class tomorrow. / Please come to school at three in the afternoon. / No eating here. / Thank you all!
5. 我的家 — 我家有爸爸和妈妈。 / 还有哥哥和我。 / 我们都很好。 / 我很喜欢我的家。
   EN: My family has a dad and a mom. / There is also my older brother and me. / We are all well. / I like my home very much.
6. 今天的天气 — 今天天气很好。 / 早上很冷，下午很热。 / 我们出去走走吧。 / 明天会下雨。
   EN: The weather is nice today. / It is cold in the morning and hot in the afternoon. / Let's go out for a walk. / It will rain tomorrow.

HSK 2 (passageIndex 12-17):

7. 生日的邀请 — 明天是我的生日。 / 你能来我家吗？ / 我们一起吃饭，唱歌。 / 你可以带一本书来吗？ / 谢谢你！
   EN: Tomorrow is my birthday. / Can you come to my home? / We will eat and sing together. / Can you bring a book? / Thank you!
8. 这个周末 — 这个周末我打算去公园。 / 天气很好，我们可以一起运动。 / 我朋友想去看电影，但是他太忙了。 / 我们下个星期再去。
   EN: This weekend I plan to go to the park. / The weather is nice, and we can exercise together. / My friend wants to see a movie, but he is too busy. / We will go next week.
9. 超市的活动 — 本超市今天有活动。 / 牛奶和面包都很便宜。 / 牛奶一瓶五块五。 / 买东西请排队。 / 谢谢你们来。
   EN: Our supermarket has a sale today. / Milk and bread are both very cheap. / Milk is five kuai fifty a bottle. / Please line up to buy things. / Thank you for coming.
10. 医院的通知 — 明天上午九点医院开门。 / 如果你生病，请先打电话。 / 生病的人要多喝水。 / 谢谢你们。
    EN: The hospital opens at nine tomorrow morning. / If you are sick, please call first. / People who are sick should drink more water. / Thank you all.
11. 学习中文 — 我最近学习中文。 / 每天我练习写字和说话。 / 我的老师很认真，也很高兴。 / 我明年想去中国旅游。 / 你也一起学吗？
    EN: I have been studying Chinese recently. / Every day I practice writing characters and speaking. / My teacher is very serious and very happy. / I want to travel to China next year. / Will you study together too?
12. 咖啡店见面 — 我们在咖啡店见面吧。 / 你想喝茶还是牛奶？ / 我先去，你到了就给我发短信。 / 我在窗边等你。 / 一会儿见！
    EN: Let's meet at the coffee shop. / Do you want tea or milk? / I'll go first; text me when you arrive. / I'll wait for you by the window. / See you soon!

The six original texts received English translations per sentence (the seed reads them from the same file).

## Verification

Node v26.15.1 for every row (`node -v`). Integration runs used a disposable Postgres container
(`pgvector/pgvector:pg16`, port 55432) set in `TEST_DATABASE_URL`; the `.env.local` database was not used.

| Command                                                                                              | Result                                                                                              |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `npx vitest run` (apps/backend, unit, first run)                                                     | 378/379 files, 3834/3836 tests; the two failures were the hard-coded HSK 1-2 dataset counts (fixed) |
| `npx vitest run` on the 4 changed unit files                                                         | 138/138 pass                                                                                        |
| `npx vitest run` (apps/backend, unit, final)                                                         | 379/379 files, 3836/3836 tests pass                                                                 |
| `npx prisma migrate deploy` (disposable DB)                                                          | all migrations applied                                                                              |
| `npx tsx prisma/seed.ts` run 1 (disposable DB)                                                       | exit 0; Passage 18 inserted; Word bulk wrote 10959 rows                                             |
| `npx tsx prisma/seed.ts` run 2 (same DB)                                                             | exit 0; Passage 0 inserted/updated, 18 unchanged; Word 0 written, 10959 unchanged                   |
| `npx tsx scripts/verify/verify-seed-counts.ts` (seeded disposable DB)                                | "All counts match!" (Passage 18, Word 10959, WordHskLevel 11058, WordCharacter 21752)               |
| `npm run test:integration` (apps/backend), first run                                                 | 565/568 pass; 2 word-count assertions (fixed) and `comprehension-gate` fail                         |
| `npm run test:integration` (apps/backend), final                                                     | 569/570 pass; 1 fail: `comprehension-gate` "grades the typed comprehension answer..."               |
| `comprehension-gate` on base commit ad534651 (separate DB, base seed, stash of this work)            | same failure (1 failed, 3 passed): pre-existing, not caused by this story                           |
| `npx vitest --config vitest.integration.config.ts run tests/integration/nest/readers-parity.test.ts` | 31/31 pass (includes the new translation assertions)                                                |
| `npm run typecheck --workspace=@mandarin/backend`                                                    | pass                                                                                                |
| `npx tsc --noEmit -p tsconfig.app.json` (apps/frontend)                                              | pass                                                                                                |
| `npm run build`                                                                                      | exit 0                                                                                              |
| `npm run check`                                                                                      | 13/13 gates pass (includes doc links, system map, content seeds)                                    |
| `npm run format:check`                                                                               | pass                                                                                                |
| `npm run lint`                                                                                       | 0 errors; 34 warnings, none in the touched files                                                    |
| `npx eslint` on the touched backend and frontend files                                               | 0 errors                                                                                            |

## Status

- Commits: —
- What landed: 12 new texts (6 HSK 1, 6 HSK 2) appended after the six originals in `demo-passages.json`, each sentence with
  `translation`; English for the six originals; the seed passes `translation` through (`seed.ts`); the segmenter's
  `enrichSentences` keeps `translation` so `GET /v1/readers/passages/:id` returns it (`SegmenterService.ts`, backend
  `EnrichedSentence` and `PassageSentence` types, frontend `SentenceData`); a content test
  (`apps/backend/prisma/__tests__/demo-passages.test.ts`) that fails on a missing translation or a missing dictionary entry
  for an HSK 1-2 word; unit tests for the enrichment and the view; an integration assertion on the by-id endpoint.
- Dictionary additions (the owner approved adding them): 16 words to `words.json`, with matching
  `word-hsk-levels.json` and `word-characters.json` rows: 每天, 一个 (existing HSK texts); 你好, 喝茶, 这个, 星期六, 看书,
  不能, 下个星期, 买东西, 开门, 写字, 咖啡店, 到了, 发短信, 窗 (new texts). Meanings and pinyin come from CC-CEDICT; each
  word's HSK level is the lowest level of any HSK 1-2 text that uses it, not an official HSK list. Owner should confirm the
  levels and the meanings (for example 到了 "at last; finally").
- Words above the text's level: none, except 红 in the name 小红 (allowed for names).
- Locked counts updated for the added words: `hsk-exam-counts.fixture.ts` (re-measured) and `verify-seed-counts.ts`.
- Not done / limitations:
  - The owner has not read the 12 new texts; the AC stays open until the owner says the Chinese and English are fine.
  - Not run: Node 24 (the `engines` version; only Node 26.15.1 is installed and no nvm or volta was found); `npm run test:full`
    (frontend suites); `npm run e2e:screens` (screens change in 54-7); `npm test` changed scope (covered by the full backend run).
  - Pre-existing failure, not in known-failures: `comprehension-gate` ("grades the typed comprehension answer ...") fails on
    base commit ad534651 as well.
  - Existing texts at HSK 3-6 still have authored words missing from the dictionary (for example 身在, 全家人, 围坐); they are
    outside the HSK 1-2 test and were not added.
  - `words.json` in `content/seed/phase2` may be regenerated by `scripts/generate/generate-word-content.ts`; the added rows
    would be lost on regeneration.
