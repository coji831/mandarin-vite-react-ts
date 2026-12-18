/**
 * @file apps/backend/src/modules/study/data/chunk-frames.ts
 * @description Curated HSK 1–2 formulaic chunk frames (Epic 35 / Story 35-7,
 * AC12, D6).
 *
 * A typed module constant — no new table and no seed change in v1. Every
 * character and every segmentable word in a frame exists in the phase-2 seed
 * and carries an HSK 1–2 tag; `data/__tests__/chunk-frames.test.ts` enforces
 * both against `content/seed/phase2/{characters,words}.json` and the
 * `character-hsk-levels` / `word-hsk-levels` tag files.
 *
 * Order is deterministic and learner-independent: the listening/speaking band
 * emitter takes the first `chunkFrameCountForBand(bandSize)` frames.
 */
import type { FormulaicChunkFrame } from "@mandarin/shared-types";

export const CHUNK_FRAMES: readonly FormulaicChunkFrame[] = Object.freeze([
  Object.freeze({ frame: "你好", pinyin: "nǐ hǎo", gloss: "hello" }),
  Object.freeze({ frame: "谢谢", pinyin: "xièxie", gloss: "thank you" }),
  Object.freeze({ frame: "对不起", pinyin: "duìbuqǐ", gloss: "sorry" }),
  Object.freeze({ frame: "没关系", pinyin: "méi guānxi", gloss: "it's okay" }),
  Object.freeze({ frame: "不客气", pinyin: "bù kèqi", gloss: "you're welcome" }),
  Object.freeze({ frame: "请问", pinyin: "qǐng wèn", gloss: "excuse me; may I ask" }),
  Object.freeze({ frame: "可以", pinyin: "kěyǐ", gloss: "can; may" }),
  Object.freeze({ frame: "好的", pinyin: "hǎo de", gloss: "okay; all right" }),
  Object.freeze({ frame: "我明白了", pinyin: "wǒ míngbai le", gloss: "I understand now" }),
  Object.freeze({ frame: "我知道了", pinyin: "wǒ zhīdào le", gloss: "I got it" }),
  Object.freeze({
    frame: "你叫什么名字",
    pinyin: "nǐ jiào shénme míngzi",
    gloss: "what is your name",
  }),
  Object.freeze({ frame: "你多大了", pinyin: "nǐ duō dà le", gloss: "how old are you" }),
  Object.freeze({
    frame: "你是哪国人",
    pinyin: "nǐ shì nǎ guó rén",
    gloss: "which country are you from",
  }),
  Object.freeze({ frame: "这是什么", pinyin: "zhè shì shénme", gloss: "what is this" }),
  Object.freeze({ frame: "多少钱", pinyin: "duōshao qián", gloss: "how much is it" }),
  Object.freeze({ frame: "太贵了", pinyin: "tài guì le", gloss: "too expensive" }),
  Object.freeze({ frame: "便宜一点", pinyin: "piányi yìdiǎn", gloss: "a little cheaper" }),
  Object.freeze({ frame: "等一下", pinyin: "děng yíxià", gloss: "wait a moment" }),
  Object.freeze({ frame: "没问题", pinyin: "méi wèntí", gloss: "no problem" }),
  Object.freeze({ frame: "我很好", pinyin: "wǒ hěn hǎo", gloss: "I'm fine" }),
  Object.freeze({ frame: "你吃饭了吗", pinyin: "nǐ chī fàn le ma", gloss: "have you eaten?" }),
  Object.freeze({ frame: "太好了", pinyin: "tài hǎo le", gloss: "great; that's wonderful" }),
  Object.freeze({ frame: "明天见", pinyin: "míngtiān jiàn", gloss: "see you tomorrow" }),
  Object.freeze({
    frame: "请再说一遍",
    pinyin: "qǐng zài shuō yí biàn",
    gloss: "please say that again",
  }),
]);
