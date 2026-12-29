import { app, clipboard, ClipboardItem, dialog, ipcMain, shell } from "electron";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, basename, extname } from "node:path";
import { pathToFileURL } from "node:url";
import type { Track } from "@shared/types/player";
import type { LocalVariableFontPayload } from "@shared/types/window";
import { getFonts } from "font-list";
import type { LocaleCode } from "@shared/types/settings";
import { setLocale } from "@main/utils/i18n";
import { systemLog } from "@main/utils/logger";
import { refreshTray } from "@main/services/tray";
import { getThumbar } from "@main/services/thumbar";
import { getMainWindow, focusMainWindow } from "@main/window";
import { fetchBytes } from "@main/utils/fetchBytes";
import { logsDir } from "@main/utils/paths";
import { consumePendingOrpheusUrl } from "@main/services/orpheus";
import { consumePendingAudioFiles } from "@main/services/externalFile";
import { testNetworkProxy } from "@main/utils/proxy";
import { store } from "@main/store";
import { lookupDownloadedFile } from "@main/services/downloadManager";

/**
 * 注册系统相关的 IPC 事件
 */
export const registerSystemIpc = (): void => {
  ipcMain.on("ping", () => systemLog.debug("pong"));

  // 渲染层拉取冷启动暂存的 orpheus 唤起 URL
  ipcMain.handle("system:consumePendingProtocolUrl", () => consumePendingOrpheusUrl());

  // 渲染层拉取冷启动暂存的外部音频文件列表
  ipcMain.handle("system:consumePendingAudioFiles", () => consumePendingAudioFiles());

  // 切换开发者工具
  ipcMain.handle("system:toggleDevTools", () => {
    const win = getMainWindow();
    if (win) {
      const wc = win.webContents;
      wc.isDevToolsOpened() ? wc.closeDevTools() : wc.openDevTools({ mode: "detach" });
    }
  });

  // 在文件管理器中显示文件
  ipcMain.handle("system:showInExplorer", (_event, filePath: string) => {
    shell.showItemInFolder(filePath);
  });

  ipcMain.handle("system:copyTrackFile", async (_event, track: Track): Promise<boolean> => {
    try {
      const filePath =
        track.source === "local"
          ? (track.cueAudioPath ?? track.path)
          : await lookupDownloadedFile(track);
      if (!filePath) return false;
      if (track.source === "local") {
        const file = await stat(filePath);
        if (!file.isFile() || file.size === 0) return false;
      }

      // text/uri-list 会被映射为各平台原生文件引用格式（Windows CF_HDROP / macOS NSFilenamesPboardType）
      const url = pathToFileURL(filePath).href;
      await clipboard.write([new ClipboardItem({ "text/uri-list": `${url}\r\n` })]);
      return true;
    } catch (error) {
      systemLog.error("复制歌曲文件失败", error);
      return false;
    }
  });

  // 打开日志目录
  ipcMain.handle("system:openLogsDir", () => shell.openPath(logsDir));

  // 切换主进程语言
  ipcMain.on("system:setLocale", (_event, locale: LocaleCode) => {
    if (setLocale(locale)) {
      refreshTray();
      getThumbar()?.refreshLocale();
    }
  });

  // 显示并聚焦主窗口
  ipcMain.handle("system:focusMainWindow", () => focusMainWindow());

  // 在主窗口打开设置弹窗
  ipcMain.handle("system:openSettings", (_event, category?: string, highlight?: string) => {
    focusMainWindow();
    getMainWindow()?.webContents.send("system:openSettings", { category, highlight });
  });

  // 获取系统已安装字体
  let fontsCache: Promise<string[]> | null = null;
  ipcMain.handle("system:listFonts", (): Promise<string[]> => {
    if (!fontsCache) {
      fontsCache = getFonts({ disableQuoting: true }).catch((err) => {
        systemLog.error("[system] listFonts failed", err);
        fontsCache = null;
        return [];
      });
    }
    return fontsCache;
  });

  // 跨平台扫描系统可选可变字体，通过 FontFace API 注册以绕过 Linux Fontconfig 静态实例锁定
  ipcMain.handle("system:getLocalVariableFonts", (): LocalVariableFontPayload[] => {
    const home = homedir();
    const searchRoots =
      process.platform === "win32"
        ? [
            join(
              process.env.LOCALAPPDATA || join(home, "AppData", "Local"),
              "Microsoft",
              "Windows",
              "Fonts",
            ),
            "C:\\Windows\\Fonts",
          ]
        : process.platform === "darwin"
          ? [join(home, "Library", "Fonts"), "/Library/Fonts"]
          : [join(home, ".local", "share", "fonts"), "/usr/local/share/fonts"];

    // 浅层递归收集候选字体文件路径（最多 3 层，避免全盘扫描开销）
    const fontFiles = new Map<string, string>();
    const collectFonts = (dir: string, depth: number): void => {
      if (depth > 3 || !existsSync(dir)) return;
      try {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, entry.name);
          if (entry.isDirectory()) {
            collectFonts(full, depth + 1);
          } else if (/\.(ttf|woff2|otf)$/i.test(entry.name)) {
            const key = entry.name.toLowerCase();
            if (!fontFiles.has(key)) fontFiles.set(key, full);
          }
        }
      } catch {
        // 忽略无权限目录
      }
    };
    searchRoots.forEach((root) => collectFonts(root, 0));

    const findMatch = (patterns: RegExp[]): string | undefined => {
      for (const regex of patterns) {
        for (const [name, fullPath] of fontFiles.entries()) {
          if (regex.test(name)) return fullPath;
        }
      }
      return undefined;
    };

    const targets: Array<{
      family: string;
      weight: string;
      unicodeRange?: string;
      patterns: RegExp[];
    }> = [
      {
        family: "MD3-GoogleSansRounded-VF",
        weight: "1 1000",
        patterns: [/^googlesansrounded-regular\.ttf$/, /^googlesansflex.*\.(woff2|ttf)$/],
      },
      {
        // Google Sans Flex 开源西里尔扩展补丁（仅接管西里尔俄语区）
        family: "MD3-KittyTuneFlex-VF",
        weight: "1 1000",
        unicodeRange: "U+0400-052F",
        patterns: [/^kittytuneflex.*\.woff2$/, /^kittytuneflex.*\.ttf$/],
      },
      {
        family: "MD3-Inter-VF",
        weight: "100 900",
        patterns: [/^inter-variablefont_opsz,wght\.ttf$/, /^intervariable.*\.(woff2|ttf)$/],
      },
      {
        family: "MD3-NotoSansSC-VF",
        weight: "100 900",
        patterns: [/^notosanssc-vf\.ttf$/, /^notosanssc\[wght\]\.(woff2|ttf)$/],
      },
      {
        family: "MD3-NotoSansJP-VF",
        weight: "100 900",
        patterns: [/^notosansjp-vf\.ttf$/, /^notosansjp\[wght\]\.(woff2|ttf)$/],
      },
    ];

    const loaded: LocalVariableFontPayload[] = [];
    for (const item of targets) {
      const fullPath = findMatch(item.patterns);
      if (!fullPath) continue;
      try {
        loaded.push({
          family: item.family,
          weight: item.weight,
          unicodeRange: item.unicodeRange,
          buffer: new Uint8Array(readFileSync(fullPath)),
        });
      } catch {
        // 忽略单个字体读取失败，自动降级至系统字体
      }
    }
    return loaded;
  });

  // 重启应用
  ipcMain.handle("system:relaunch", () => {
    store.flushImmediate();
    app.relaunch();
    app.exit(0);
  });

  // 测试当前网络代理
  ipcMain.handle("system:testNetworkProxy", () => testNetworkProxy());

  // 把封面图 URL 拉成字节回渲染层
  // 用于 canvas 取色等需要绕过跨域 tainted 的场景；限定 image/* 响应
  ipcMain.handle("system:fetchRemoteBytes", async (_event, url: string) => {
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) {
      return { success: false, error: "无效的 URL" };
    }
    const buf = await fetchBytes(url, { requireImage: true });
    return { success: true, data: buf };
  });

  // 弹出保存对话框让用户选择位置，默认指向下载目录
  ipcMain.handle(
    "system:saveFile",
    async (
      _event,
      data: ArrayBuffer,
      fileName: string,
      title: string,
    ): Promise<{ success: boolean; path?: string; canceled?: boolean; error?: string }> => {
      try {
        // 只取末段并清洗非法字符
        const safeName = basename(fileName)
          .replace(/[\\/:*?"<>|]/g, " ")
          .trim();
        if (!safeName || safeName === "." || safeName === "..") {
          return { success: false, error: "invalid file name" };
        }
        const ext = extname(safeName).slice(1);
        const result = await dialog.showSaveDialog({
          title,
          defaultPath: join(app.getPath("downloads"), safeName),
          filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : undefined,
        });
        if (result.canceled || !result.filePath) return { success: false, canceled: true };
        await writeFile(result.filePath, Buffer.from(data));
        return { success: true, path: result.filePath };
      } catch (error) {
        systemLog.error("[system] saveFile failed", error);
        return { success: false, error: String(error) };
      }
    },
  );
};
