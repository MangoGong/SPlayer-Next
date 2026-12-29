import type { Component } from "vue";
import type { SystemConfig } from "@shared/types/settings";
import IconMaterialSymbolsHomeRounded from "~icons/material-symbols/home-rounded";
import IconMaterialSymbolsMusicNoteRounded from "~icons/material-symbols/music-note-rounded";
import IconMaterialSymbolsPersonRounded from "~icons/material-symbols/person-rounded";
import IconMaterialSymbolsAlbumRounded from "~icons/material-symbols/album-rounded";
import IconMaterialSymbolsFolderRounded from "~icons/material-symbols/folder-rounded";
import IconMaterialSymbolsPieChartRounded from "~icons/material-symbols/pie-chart-rounded";
import IconMaterialSymbolsLibraryMusicRounded from "~icons/material-symbols/library-music-rounded";
import IconMaterialSymbolsFavoriteOutline from "~icons/material-symbols/favorite-outline-rounded";
import IconMaterialSymbolsStarRounded from "~icons/material-symbols/star-rounded";
import IconMaterialSymbolsHistoryRounded from "~icons/material-symbols/history-rounded";
import IconMaterialSymbolsDownloadRounded from "~icons/material-symbols/download-rounded";
import IconMaterialSymbolsCloudRounded from "~icons/material-symbols/cloud-rounded";

/** 侧边栏固定导航项元数据 */
export interface SidebarNavEntry {
  /** 路由路径，同时作为菜单 key */
  key: string;
  /** i18n key */
  labelKey: string;
  icon: Component;
  /** 固定显示，不允许隐藏 */
  pinned?: true;
  /** 依赖的可开关功能，功能关闭时入口不可用 */
  feature?: "download" | "streaming";
}

const SIDEBAR_NAV_ENTRIES: SidebarNavEntry[] = [
  { key: "/", labelKey: "nav.home", icon: IconMaterialSymbolsHomeRounded, pinned: true },
  { key: "/library", labelKey: "nav.library", icon: IconMaterialSymbolsMusicNoteRounded },
  { key: "/artists/local", labelKey: "artist.label", icon: IconMaterialSymbolsPersonRounded },
  { key: "/albums/local", labelKey: "album.label", icon: IconMaterialSymbolsAlbumRounded },
  { key: "/folders", labelKey: "folder.label", icon: IconMaterialSymbolsFolderRounded },
  { key: "/stats", labelKey: "stats.label", icon: IconMaterialSymbolsPieChartRounded },
  { key: "/liked", labelKey: "nav.liked", icon: IconMaterialSymbolsFavoriteOutline },
  { key: "/favorites", labelKey: "nav.favorites", icon: IconMaterialSymbolsStarRounded },
  { key: "/cloud", labelKey: "nav.cloud", icon: IconMaterialSymbolsCloudRounded },
  {
    key: "/download",
    labelKey: "nav.download",
    icon: IconMaterialSymbolsDownloadRounded,
    feature: "download",
  },
  {
    key: "/streaming",
    labelKey: "nav.streaming",
    icon: IconMaterialSymbolsLibraryMusicRounded,
    feature: "streaming",
  },
  { key: "/history", labelKey: "nav.history", icon: IconMaterialSymbolsHistoryRounded },
];

/** key → 导航项元数据 */
export const SIDEBAR_NAV_META: Record<string, SidebarNavEntry> = Object.fromEntries(
  SIDEBAR_NAV_ENTRIES.map((entry) => [entry.key, entry]),
);

/**
 * 导航项依赖的功能是否已关闭
 * @param entry - 导航项
 * @param system - 系统配置
 * @returns 功能关闭时为 true
 */
export const isNavFeatureOff = (entry: SidebarNavEntry, system: SystemConfig): boolean =>
  !!entry.feature && !system[entry.feature].enabled;

/**
 * 按存档顺序重排列表：存档中不存在的项排在最前
 * 其余项按存档顺序跟随；空存档返回原列表
 * @param items - 自然顺序列表
 * @param order - 存档的 key 顺序
 * @returns 重排后的列表
 */
export const applySavedOrder = <T extends { key: string }>(items: T[], order: string[]): T[] => {
  if (order.length === 0) return items;
  const map = new Map(items.map((item) => [item.key, item]));
  const ordered: T[] = [];
  for (const key of order) {
    const item = map.get(key);
    if (!item) continue;
    ordered.push(item);
    map.delete(key);
  }
  return [...map.values(), ...ordered];
};
