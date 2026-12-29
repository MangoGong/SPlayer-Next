/**
 * 歌词简繁中文转换与日文汉字修复（基于 OpenCC）
 */

import type { LyricLine } from "lyric-kit";

import type { CjkTransformMode } from "@shared/types/opencc";
import { transformLyricText } from "lyric-kit";

/** 匹配汉字（CJK 统一表意文字） */
const HAN_CHAR_RE = /\p{Script=Han}/u;

/** 匹配日语假名（平假名、片假名、长音及半角片假名） */
const KANA_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\u30FC\uFF66-\uFF9F]/u;

/** 无假名行中出现这些现代中文高频虚词/语气词时，视为中日双语歌曲中的中文行，跳过日文修复 */
const CHINESE_ONLY_LINE_RE = /[这们么吗呢吧啊哦咱哪谁啥个没让给]/;

/** 匹配「发」在日文语境下对应「髪」的前置词（同时兼容简化字前缀） */
const HAIR_PREFIX_RE =
  /([黒黑]|[長长][いく]?|短[いく]?|金|茶|白|[銀银]|赤|青|[紅红]|[藍蓝]|濡れ[たる]?|前|後ろ?|横|癖|くせ|艶|美し[いく]?|[細细][いく]?|柔らか[いく]?|さらさら[のな]?|なびく|[揺摇]れ[るた]|[結结][ぶんだ]|梳[くか]|切[るっ]|染め[るた]|[撫抚]で[るた]|かき上げ[るた]|ほど[くけ]|君の|あなたの|彼女の|その|この)发/g;

/** 匹配「发」在日文语境下对应「髪」的后置词 */
const HAIR_SUFFIX_RE =
  /发(?=型|色|飾|饰|留|結|结|質|质|先|毛|の毛|を(?:なび|揺ら|切|結|结|梳|撫|かき上|乾か|染め|ほど|洗|束ね)|が(?:なび|揺れ|伸び|濡れ|乾|絡|香))/g;

/** 匹配「历」在日文语境下对应「暦」的前置词 */
const CALENDAR_PREFIX_RE = /(西|和|旧|新|太陰|太陽|月|年|歳)历/g;

/** 匹配「历」在日文语境下对应「暦」的后置词 */
const CALENDAR_SUFFIX_RE = /历(?=日|月|年)/g;

/** 缓存的 JIS X 0208 第一水准汉字集合（2965 个常用日文汉字） */
let jisLevel1Cache: Set<string> | null = null;

/**
 * 获取 JIS X 0208 第一水准汉字集合，用于保护已有日文常用字（如 叶/里/着/干/云）不被误改
 * @returns JIS 第一水准汉字集合
 */
export const getJisLevel1KanjiSet = (): Set<string> => {
  if (jisLevel1Cache) return jisLevel1Cache;
  const set = new Set<string>();
  try {
    const bytes: number[] = [];
    for (let hi = 0x88; hi <= 0x98; hi++) {
      const loStart = hi === 0x88 ? 0x9f : 0x40;
      const loEnd = hi === 0x98 ? 0x72 : 0xfc;
      for (let lo = loStart; lo <= loEnd; lo++) {
        if (lo === 0x7f) continue;
        bytes.push(hi, lo);
      }
    }
    const decoded = new TextDecoder("shift_jis").decode(new Uint8Array(bytes));
    for (const ch of decoded) {
      if (ch !== "\uFFFD") set.add(ch);
    }
  } catch {
    // 运行环境不支持 shift_jis 解码器时退化为空集合
  }
  jisLevel1Cache = set;
  return set;
};

/**
 * 在 OpenCC 转换前处理日文歌词中高频「一简多日」歧义字
 * @param text - 整行日文原文
 * @returns 消歧后的文本
 */
export const applyJapaneseKanjiDisambiguation = (text: string): string => {
  let result = text;
  if (result.includes("发")) {
    result = result.replace(HAIR_PREFIX_RE, "$1髪").replace(HAIR_SUFFIX_RE, "髪");
  }
  if (result.includes("历")) {
    result = result.replace(CALENDAR_PREFIX_RE, "$1暦").replace(CALENDAR_SUFFIX_RE, "暦");
  }
  return result;
};

/**
 * 将日文歌词行中混入的简体汉字还原为日本新字体（s2t -> t2jp）
 * 仅处理判定为日语的原文词列表，跳过 JIS 第一水准已有日文汉字，不触碰中文歌曲与翻译行
 * @param lines - 已完成语言标注的歌词行数组
 * @returns 修复后的歌词行数组
 */
export const repairJapaneseLyricKanji = async (lines: LyricLine[]): Promise<LyricLine[]> => {
  if (!lines || lines.length === 0) return lines;
  if (typeof window === "undefined" || !window.api?.opencc?.convertBatch) {
    return lines;
  }

  const jisLevel1 = getJisLevel1KanjiSet();
  const targetIndices: number[] = [];
  const originalLineTexts: string[] = [];
  const preparedTexts: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.language !== "ja" || !line.words?.length) continue;

    const fullText = line.words.map((w) => w.word).join("");
    if (!KANA_RE.test(fullText) && CHINESE_ONLY_LINE_RE.test(fullText)) continue;
    let needsRepair = false;
    for (const ch of fullText) {
      if (HAN_CHAR_RE.test(ch) && !jisLevel1.has(ch)) {
        needsRepair = true;
        break;
      }
    }
    if (!needsRepair) continue;

    targetIndices.push(i);
    originalLineTexts.push(fullText);
    preparedTexts.push(applyJapaneseKanjiDisambiguation(fullText));
  }

  if (targetIndices.length === 0) return lines;

  try {
    const tradTexts = await window.api.opencc.convertBatch(preparedTexts, "s2t");
    if (!tradTexts || tradTexts.length !== preparedTexts.length) return lines;
    const jpTexts = await window.api.opencc.convertBatch(tradTexts, "t2jp");
    if (!jpTexts || jpTexts.length !== preparedTexts.length) return lines;

    let changed = false;
    const resultLines = [...lines];

    for (let idx = 0; idx < targetIndices.length; idx++) {
      const lineIndex = targetIndices[idx];
      const origChars = Array.from(originalLineTexts[idx]);
      const convertedChars = Array.from(jpTexts[idx]);
      // 仅在等长一对一字符映射下回写，确保逐字时间戳完全对齐
      if (origChars.length !== convertedChars.length) continue;

      let lineChanged = false;
      const mergedChars = origChars.map((ch, pos) => {
        if (HAN_CHAR_RE.test(ch) && !jisLevel1.has(ch) && convertedChars[pos] !== ch) {
          lineChanged = true;
          return convertedChars[pos];
        }
        return ch;
      });
      if (!lineChanged) continue;

      changed = true;
      const line = lines[lineIndex];
      let cursor = 0;
      const nextWords = line.words.map((wordItem) => {
        const len = Array.from(wordItem.word).length;
        const nextWord = mergedChars.slice(cursor, cursor + len).join("");
        cursor += len;
        return nextWord === wordItem.word ? wordItem : { ...wordItem, word: nextWord };
      });
      resultLines[lineIndex] = { ...line, words: nextWords };
    }

    return changed ? resultLines : lines;
  } catch (error) {
    console.error("[OpenCC] 日文歌词汉字修复失败:", error);
    return lines;
  }
};

/**
 * 对歌词行数组应用 OpenCC 简繁转换
 * @param lines - 原始歌词行数组
 * @param mode - 转换模式
 * @returns 转换后的歌词行数组
 */
export const applyLyricCjkTransform = async (
  lines: LyricLine[],
  mode: CjkTransformMode,
): Promise<LyricLine[]> => {
  if (!lines || lines.length === 0 || !mode || mode === "none") {
    return lines;
  }

  if (typeof window === "undefined" || !window.api?.opencc?.convertBatch) {
    return lines;
  }

  try {
    return await transformLyricText(lines, (texts) => window.api.opencc.convertBatch(texts, mode));
  } catch (error) {
    console.error("[OpenCC] 歌词转换失败:", error);
    return lines;
  }
};
