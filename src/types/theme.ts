/** 主题模式 */
export type ThemeMode = "light" | "dark" | "system";

/** 主题颜色来源 */
export type ThemeSource = "default" | "custom" | "cover" | "solid";

/** MD3 2025 动态配色方案算法 */
export type ThemeColorScheme = "tonalSpot" | "expressive" | "fidelity" | "vibrant";

/** 背景层外观风格 */
export type AppearanceStyle = "solid" | "image";

/** 图片背景配置 */
export interface ImageBackgroundConfig {
  /** cache:// URL */
  src: string;
  /** 背景模糊半径（px，0~80） */
  blur: number;
  /** 遮罩浓度（0~1） */
  dim: number;
  /** 缩放倍数（1~2） */
  scale: number;
}

/** 主题色板（值为 "R G B" 格式，用于 CSS rgb() / <alpha-value>） */
export interface ThemePalette {
  /** 主色 */
  primary: string;
  /** 主色容器（按钮背景等） */
  primaryContainer: string;
  /** 主色上的文字 */
  onPrimary: string;
  /** 主色容器上的文字 */
  onPrimaryContainer: string;
  /** 次要色 */
  secondary: string;
  /** 次要色上的文字 */
  onSecondary: string;
  /** 次要色容器（胶囊选中态、标签页等） */
  secondaryContainer: string;
  /** 次要色容器上的文字 */
  onSecondaryContainer: string;
  /** 第三强调色 */
  tertiary: string;
  /** 第三强调色上的文字 */
  onTertiary: string;
  /** 第三强调色容器 */
  tertiaryContainer: string;
  /** 第三强调色容器上的文字 */
  onTertiaryContainer: string;
  /** 主背景 */
  surface: string;
  /** 柔和暗背景 */
  surfaceDim: string;
  /** 最低层级容器表面 */
  surfaceContainerLowest: string;
  /** 低层级容器表面（侧边栏、卡片默认底色） */
  surfaceContainerLow: string;
  /** 标准层级容器表面（卡片悬浮、列表项底色） */
  surfaceContainer: string;
  /** 高层级容器表面（输入框、弹窗、悬浮播放栏） */
  surfaceContainerHigh: string;
  /** 最高层级容器表面（浮层菜单、气泡、弹出框） */
  surfaceContainerHighest: string;
  /** 次级背景（兼容映射至 surfaceContainer） */
  surfaceAlt: string;
  /** 面板背景（兼容映射至 surfaceContainerLow） */
  surfacePanel: string;
  /** 高亮浮层背景（兼容映射至 surfaceContainerHighest） */
  surfaceBright: string;
  /** 背景上的主文字 */
  onSurface: string;
  /** 背景上的次级文字 */
  onSurfaceVariant: string;
  /** 边框/分割线 */
  outline: string;
  /** 淡边框 */
  outlineVariant: string;
  /** 反色表面（Tooltip、Snackbar） */
  inverseSurface: string;
  /** 反色表面文字 */
  inverseOnSurface: string;
  /** 反色主色 */
  inversePrimary: string;
  /** 错误色 */
  error: string;
  /** 错误色文字 */
  onError: string;
  /** 错误容器 */
  errorContainer: string;
  /** 错误容器文字 */
  onErrorContainer: string;
}
