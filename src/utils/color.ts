import {
  argbFromHex,
  QuantizerCelebi,
  Hct,
  SchemeExpressive,
  SchemeFidelity,
  SchemeMonochrome,
  SchemeTonalSpot,
  SchemeVibrant,
  type DynamicScheme,
} from "@material/material-color-utilities";
import type { ThemeColorScheme, ThemePalette } from "@/types/theme";
import { useSettingsStore } from "@/stores/settings";
import { useThemeStore } from "@/stores/theme";

/** 默认主色 */
export const DEFAULT_PRIMARY = "#fe7971";
/** 封面取色竞态 token */
let coverColorToken = 0;
/** 封面取样大小 */
const COVER_SAMPLE_SIZE = 64;
/** 封面边缘留白 */
const COVER_EDGE_MARGIN = 3;
/** 封面最小色度 */
const MIN_COVER_CHROMA = 8;
/** 彩色区域至少覆盖该比例，避免少量点缀色覆盖大面积中性色 */
const MIN_COLORFUL_POPULATION_RATIO = 0.12;

/** 将 ARGB 整数转为 HEX 字符串 */
const argbToHex = (argb: number): string => {
  const r = (argb >> 16) & 0xff;
  const g = (argb >> 8) & 0xff;
  const b = argb & 0xff;
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

/**
 * 将 ARGB 整数转为 CSS rgb() 使用的 "R G B" 字符串
 * @param argb - ARGB 颜色整数
 * @returns 空格分隔的 RGB 通道字符串
 */
const argbToRgbTriplet = (argb: number): string =>
  `${(argb >> 16) & 0xff} ${(argb >> 8) & 0xff} ${argb & 0xff}`;

/**
 * 从 MD3 DynamicScheme 提取完整色板令牌
 * @param accent - 提供主/次/第三强调色的方案
 * @param surfaceSource - 提供 5 级表面层级与中性文字的方案
 * @returns 完整 ThemePalette
 */
const buildPaletteFromSchemes = (
  accent: DynamicScheme,
  surfaceSource: DynamicScheme,
): ThemePalette => {
  const surface = argbToRgbTriplet(surfaceSource.surface);
  const surfaceContainerLowest = argbToRgbTriplet(surfaceSource.surfaceContainerLowest);
  const surfaceContainerLow = argbToRgbTriplet(surfaceSource.surfaceContainerLow);
  const surfaceContainer = argbToRgbTriplet(surfaceSource.surfaceContainer);
  const surfaceContainerHigh = argbToRgbTriplet(surfaceSource.surfaceContainerHigh);
  const surfaceContainerHighest = argbToRgbTriplet(surfaceSource.surfaceContainerHighest);

  return {
    primary: argbToRgbTriplet(accent.primary),
    primaryContainer: argbToRgbTriplet(accent.primaryContainer),
    onPrimary: argbToRgbTriplet(accent.onPrimary),
    onPrimaryContainer: argbToRgbTriplet(accent.onPrimaryContainer),
    secondary: argbToRgbTriplet(accent.secondary),
    onSecondary: argbToRgbTriplet(accent.onSecondary),
    secondaryContainer: argbToRgbTriplet(accent.secondaryContainer),
    onSecondaryContainer: argbToRgbTriplet(accent.onSecondaryContainer),
    tertiary: argbToRgbTriplet(accent.tertiary),
    onTertiary: argbToRgbTriplet(accent.onTertiary),
    tertiaryContainer: argbToRgbTriplet(accent.tertiaryContainer),
    onTertiaryContainer: argbToRgbTriplet(accent.onTertiaryContainer),
    surface,
    surfaceDim: argbToRgbTriplet(surfaceSource.surfaceDim),
    surfaceContainerLowest,
    surfaceContainerLow,
    surfaceContainer,
    surfaceContainerHigh,
    surfaceContainerHighest,
    // 兼容现有语义别名，保证未迁移组件平滑对齐 MD3E 表面层级
    surfaceAlt: surfaceContainer,
    surfacePanel: surfaceContainerLow,
    surfaceBright: surfaceContainerHighest,
    onSurface: argbToRgbTriplet(surfaceSource.onSurface),
    onSurfaceVariant: argbToRgbTriplet(surfaceSource.onSurfaceVariant),
    outline: argbToRgbTriplet(surfaceSource.outline),
    outlineVariant: argbToRgbTriplet(surfaceSource.outlineVariant),
    inverseSurface: argbToRgbTriplet(surfaceSource.inverseSurface),
    inverseOnSurface: argbToRgbTriplet(surfaceSource.inverseOnSurface),
    inversePrimary: argbToRgbTriplet(accent.inversePrimary),
    error: argbToRgbTriplet(accent.error),
    onError: argbToRgbTriplet(accent.onError),
    errorContainer: argbToRgbTriplet(accent.errorContainer),
    onErrorContainer: argbToRgbTriplet(accent.onErrorContainer),
  };
};

/** 生成单调中性 5 级表面方案 */
const createNeutralScheme = (isDark: boolean): DynamicScheme =>
  new SchemeMonochrome(Hct.fromInt(argbFromHex("#7c7c84")), isDark, 0.0);

/** 纯色色板 — 浅色（MD3E 2025 单调中性 5 级表面） */
export const SOLID_PALETTE_LIGHT: ThemePalette = (() => {
  const neutral = createNeutralScheme(false);
  return buildPaletteFromSchemes(neutral, neutral);
})();

/** 纯色色板 — 深色（MD3E 2025 单调中性 5 级表面） */
export const SOLID_PALETTE_DARK: ThemePalette = (() => {
  const neutral = createNeutralScheme(true);
  return buildPaletteFromSchemes(neutral, neutral);
})();

/** 根据位置给中心主体区域更高权重，降低边框和角落装饰干扰 */
const sampleWeight = (x: number, y: number): number => {
  const center = (COVER_SAMPLE_SIZE - 1) / 2;
  const dx = (x - center) / center;
  const dy = (y - center) / center;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance < 0.34) return 3;
  if (distance < 0.58) return 2;
  return 1;
};

/** 从量化后的候选中选封面代表色 */
const pickRepresentativeCoverColor = (colors: Map<number, number>): number | null => {
  const entries = Array.from(colors);
  if (entries.length === 0) return null;
  const totalCount = entries.reduce((sum, [, count]) => sum + count, 0);
  const colorfulEntries = entries.filter(([argb]) => {
    const hct = Hct.fromInt(argb);
    return hct.chroma >= MIN_COVER_CHROMA && hct.tone >= 10 && hct.tone <= 94;
  });
  const colorfulCount = colorfulEntries.reduce((sum, [, count]) => sum + count, 0);
  if (colorfulCount / totalCount < MIN_COLORFUL_POPULATION_RATIO) return null;
  const maxCount = Math.max(...colorfulEntries.map(([, count]) => count));

  let best: number | null = null;
  let bestScore = 0;
  for (const [argb, count] of colorfulEntries) {
    const hct = Hct.fromInt(argb);
    const populationScore = Math.pow(count / maxCount, 0.72);
    const chromaScore = Math.min(hct.chroma / 52, 1);
    const toneScore = Math.max(0, 1 - Math.abs(hct.tone - 58) / 58);
    const score = populationScore * 0.58 + chromaScore * 0.28 + toneScore * 0.14;
    if (score > bestScore) {
      best = argb;
      bestScore = score;
    }
  }
  return best;
};

/** 把真实代表色约束到适合作为背景基色的范围 */
const toCoverBaseColor = (argb: number): string => {
  const hct = Hct.fromInt(argb);
  const tone = Math.min(72, Math.max(28, hct.tone));
  const chroma = Math.min(64, Math.max(12, hct.chroma));
  return argbToHex(Hct.from(hct.hue, chroma, tone).toInt());
};

/** 从封面代表色派生播放器前景 UI 色 */
const toCoverUiColor = (hex: string): string => {
  const hct = Hct.fromInt(argbFromHex(hex));
  const tone = 88;
  const chroma = Math.min(30, Math.max(14, hct.chroma * 0.48));
  return argbToHex(Hct.from(hct.hue, chroma, tone).toInt());
};

/** 将 HEX 字符串转为 "R G B" 字符串 */
export const hexToRgb = (hex: string): string => {
  return `${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)}`;
};

/**
 * 按选定算法实例化 Material 3 2025 动态配色方案
 * @param sourceHct - 源颜色 HCT
 * @param isDark - 是否为深色模式
 * @param colorScheme - 动态配色算法类型
 * @returns 对应的 DynamicScheme 实例
 */
const createDynamicScheme = (
  sourceHct: Hct,
  isDark: boolean,
  colorScheme: ThemeColorScheme,
): DynamicScheme => {
  switch (colorScheme) {
    case "expressive":
      return new SchemeExpressive(sourceHct, isDark, 0.0, "2025");
    case "fidelity":
      return new SchemeFidelity(sourceHct, isDark, 0.0, "2025");
    case "vibrant":
      return new SchemeVibrant(sourceHct, isDark, 0.0, "2025");
    default:
      return new SchemeTonalSpot(sourceHct, isDark, 0.0, "2025");
  }
};

/**
 * 根据主色 HEX 和明暗模式生成 Material 3 2025 动态色板
 * @param hex - 源颜色 HEX
 * @param isDark - 是否为深色模式
 * @param globalTint - 是否为全表面着色；关闭时保留 5 级中性表面与动态强调色
 * @param colorScheme - 动态配色算法（默认 tonalSpot）
 * @returns 完整 MD3E ThemePalette
 */
export const generatePalette = (
  hex: string,
  isDark: boolean,
  globalTint = false,
  colorScheme: ThemeColorScheme = "tonalSpot",
): ThemePalette => {
  const safeHex = typeof hex === "string" && hex.startsWith("#") ? hex : DEFAULT_PRIMARY;
  const sourceHct = Hct.fromInt(argbFromHex(safeHex));
  const accentScheme = createDynamicScheme(sourceHct, isDark, colorScheme);
  const surfaceSource = globalTint ? accentScheme : createNeutralScheme(isDark);
  return buildPaletteFromSchemes(accentScheme, surfaceSource);
};

/**
 * 从 HTMLImageElement 提取主色并应用
 * 缩放到 50×50 降低计算量，经 QuantizerCelebi 量化 + Score 评分
 * @param img 封面图片元素，无封面传 null
 */
export const extractColorFromImage = (img: HTMLImageElement | null): void => {
  const themeStore = useThemeStore();
  if (!img || !useSettingsStore().player.followCoverColor) {
    themeStore.coverColor = null;
    return;
  }
  themeStore.coverColor = extractColorFromImageElement(img);
};

/**
 * 从图片 URL 提取主色并应用（不依赖 DOM 渲染）
 * 适用于启动时组件还未挂载的场景
 * http(s) URL 走主进程取字节构造 blob URL，避免跨域 canvas tainted
 * @param url 封面图片 URL，传 null 清除颜色
 */
export const extractColorFromUrl = (url: string | null): void => {
  const themeStore = useThemeStore();
  const token = ++coverColorToken;
  if (!url || !useSettingsStore().player.followCoverColor) {
    themeStore.coverColor = null;
    return;
  }
  if (/^https?:\/\//i.test(url)) {
    void loadColorFromRemote(url, token);
    return;
  }
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (token !== coverColorToken || !useSettingsStore().player.followCoverColor) return;
    themeStore.coverColor = extractColorFromImageElement(img);
  };
  img.onerror = () => {
    if (token !== coverColorToken) return;
    themeStore.coverColor = null;
  };
  img.src = url;
};

/** 跨域封面：主进程拉字节 → blob URL → 同源 canvas 取色 */
const loadColorFromRemote = async (url: string, token: number): Promise<void> => {
  const settings = useSettingsStore();
  const themeStore = useThemeStore();
  try {
    const result = await window.api.system.fetchRemoteBytes(url);
    if (token !== coverColorToken || !settings.player.followCoverColor) return;
    if (!result.success || !result.data) {
      themeStore.coverColor = null;
      return;
    }
    const blob = new Blob([new Uint8Array(result.data)]);
    const blobUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (token !== coverColorToken || !settings.player.followCoverColor) {
        URL.revokeObjectURL(blobUrl);
        return;
      }
      themeStore.coverColor = extractColorFromImageElement(img);
      URL.revokeObjectURL(blobUrl);
    };
    img.onerror = () => {
      if (token !== coverColorToken) {
        URL.revokeObjectURL(blobUrl);
        return;
      }
      themeStore.coverColor = null;
      URL.revokeObjectURL(blobUrl);
    };
    img.src = blobUrl;
  } catch {
    if (token !== coverColorToken) return;
    themeStore.coverColor = null;
  }
};

/**
 * 从图片 URL 提取主色
 * @returns 主色 HEX 或 null（图片加载失败 / 单调 / 低彩度）
 */
export const extractColorFromImageUrl = (url: string): Promise<string | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(extractColorFromImageElement(img));
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

/**
 * 从 HTMLImageElement 提取主色 HEX，纯计算，不操作 store
 * @returns 主色 HEX 或 null（单调/低彩度时）
 */
const extractColorFromImageElement = (img: HTMLImageElement): string | null => {
  const canvas = document.createElement("canvas");
  canvas.width = COVER_SAMPLE_SIZE;
  canvas.height = COVER_SAMPLE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  // 跨域无 CORS 头会污染 canvas；图片状态异常时 drawImage 也可能抛错
  let data: Uint8ClampedArray;
  try {
    ctx.drawImage(
      img,
      0,
      0,
      img.naturalWidth,
      img.naturalHeight,
      0,
      0,
      COVER_SAMPLE_SIZE,
      COVER_SAMPLE_SIZE,
    );
    data = ctx.getImageData(0, 0, COVER_SAMPLE_SIZE, COVER_SAMPLE_SIZE).data;
  } catch {
    canvas.width = 0;
    canvas.height = 0;
    return null;
  }
  // RGBA → ARGB int
  const pixels: number[] = [];
  for (let y = COVER_EDGE_MARGIN; y < COVER_SAMPLE_SIZE - COVER_EDGE_MARGIN; y++) {
    for (let x = COVER_EDGE_MARGIN; x < COVER_SAMPLE_SIZE - COVER_EDGE_MARGIN; x++) {
      const i = (y * COVER_SAMPLE_SIZE + x) * 4;
      if (data[i + 3] < 16) continue;
      const argb = ((data[i + 3] << 24) | (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) >>> 0;
      const weight = sampleWeight(x, y);
      for (let j = 0; j < weight; j++) pixels.push(argb);
    }
  }
  if (pixels.length === 0) return null;
  const quantized = QuantizerCelebi.quantize(pixels, 128);
  const picked = pickRepresentativeCoverColor(quantized);
  if (!picked) return null;
  // 释放 canvas GPU 资源
  canvas.width = 0;
  canvas.height = 0;
  return toCoverBaseColor(picked);
};

/**
 * 将色板和封面主色写入 CSS 自定义属性，并切换明暗 class
 */
export const applyThemeToDOM = (
  palette: ThemePalette,
  coverColorHex: string | null,
  isDark: boolean,
): void => {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(palette)) {
    const cssVar = `--s-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;
    root.style.setProperty(cssVar, value);
  }
  root.style.setProperty(
    "--s-cover",
    coverColorHex ? hexToRgb(toCoverUiColor(coverColorHex)) : "239 239 239",
  );
  root.style.setProperty("--s-cover-base", coverColorHex ? hexToRgb(coverColorHex) : "20 20 28");
  root.classList.toggle("dark", isDark);
};
