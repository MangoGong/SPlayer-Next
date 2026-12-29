import { afterEach, describe, expect, it, vi } from "vitest";
import type { LyricLine } from "lyric-kit";
import {
  applyJapaneseKanjiDisambiguation,
  getJisLevel1KanjiSet,
  repairJapaneseLyricKanji,
} from "./cjkTransform";

const makeLine = (
  words: string[],
  language?: LyricLine["language"],
  translatedLyric = "",
): LyricLine => ({
  startTime: 0,
  endTime: 3000,
  words: words.map((word, idx) => ({
    word,
    startTime: idx * 500,
    endTime: (idx + 1) * 500,
  })),
  translatedLyric,
  romanLyric: "",
  isBG: false,
  isDuet: false,
  language,
});

const mockOpenccMap: Record<string, Record<string, string>> = {
  s2t: {
    诱: "誘",
    间: "間",
    见: "見",
    银: "銀",
    发: "發",
    梦: "夢",
    泪: "淚",
    叶: "葉",
    历: "歷",
    长: "長",
  },
  t2jp: {
    發: "発",
    淚: "涙",
    歷: "歴",
  },
};

const installMockOpencc = () => {
  const convertBatch = vi.fn(async (texts: string[], mode: string) => {
    const table = mockOpenccMap[mode] ?? {};
    return texts.map((text) =>
      Array.from(text)
        .map((ch) => table[ch] ?? ch)
        .join(""),
    );
  });
  vi.stubGlobal("window", { api: { opencc: { convertBatch } } });
  return convertBatch;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cjkTransform - repairJapaneseLyricKanji", () => {
  it("builds JIS X 0208 Level 1 kanji set", () => {
    const jis1 = getJisLevel1KanjiSet();
    expect(jis1.size).toBe(2965);
    expect(jis1.has("叶")).toBe(true);
    expect(jis1.has("里")).toBe(true);
    expect(jis1.has("着")).toBe(true);
    expect(jis1.has("诱")).toBe(false);
    expect(jis1.has("发")).toBe(false);
  });

  it("disambiguates 发 and 历 in Japanese context", () => {
    expect(applyJapaneseKanjiDisambiguation("長い发を揺らして")).toBe("長い髪を揺らして");
    expect(applyJapaneseKanjiDisambiguation("黒发がなびく")).toBe("黒髪がなびく");
    expect(applyJapaneseKanjiDisambiguation("出発の朝")).toBe("出発の朝");
    expect(applyJapaneseKanjiDisambiguation("新历の春")).toBe("新暦の春");
  });

  it("repairs stray simplified kanji in Japanese lines while preserving timestamps and translations", async () => {
    const convertBatch = installMockOpencc();
    const lines: LyricLine[] = [
      makeLine(
        ["夜", "空", "に", "诱", "わ", "れ", "见", "た", "银", "の", "间"],
        "ja",
        "被夜空诱惑看见银色间隙",
      ),
      makeLine(["夢", "が", "叶", "う", "发", "を", "切", "る"], "ja", "梦想成真剪去长发"),
      makeLine(["长", "い", "发", "と", "出", "发"], "ja"),
      makeLine(["中文歌词", "诱惑", "见面"], "zh-CN", ""),
    ];

    const repaired = await repairJapaneseLyricKanji(lines);

    expect(convertBatch).toHaveBeenCalledTimes(2);
    expect(repaired[0].words.map((w) => w.word).join("")).toBe("夜空に誘われ見た銀の間");
    // 保持逐字时间戳和中文翻译不被修改
    expect(repaired[0].words[3]).toEqual({ word: "誘", startTime: 1500, endTime: 2000 });
    expect(repaired[0].translatedLyric).toBe("被夜空诱惑看见银色间隙");
    // 叶属于 JIS 第一水准，保持为 叶 而不被 s2t 误改为 葉；发在「发を切る」语境下正确转为 髪
    expect(repaired[1].words.map((w) => w.word).join("")).toBe("夢が叶う髪を切る");
    // 同一行内分别识别 髪 与 発（长 -> 長，因为这里 mock 未映射 长 故仅测 发）
    expect(repaired[2].words.map((w) => w.word).join("")).toBe("長い髪と出発");
    // 中文歌词行保持原样
    expect(repaired[3]).toBe(lines[3]);
  });

  it("skips Chinese lines in bilingual songs even when inferred as ja without kana", async () => {
    const convertBatch = installMockOpencc();
    const lines: LyricLine[] = [makeLine(["这是一句中文歌词", "诱惑见面"], "ja")];

    const repaired = await repairJapaneseLyricKanji(lines);

    expect(convertBatch).not.toHaveBeenCalled();
    expect(repaired).toBe(lines);
  });

  it("skips IPC completely when Japanese lines have no non-JIS-L1 kanji", async () => {
    const convertBatch = installMockOpencc();
    const lines: LyricLine[] = [makeLine(["真夜中すぎの恋", "夢が叶う"], "ja")];

    const repaired = await repairJapaneseLyricKanji(lines);

    expect(convertBatch).not.toHaveBeenCalled();
    expect(repaired).toBe(lines);
  });
});
