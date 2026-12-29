let fontsInitialized = false;

/**
 * 通过 FontFace API 自动注册本机已安装的可选可变字体，绕过 Linux Fontconfig 静态实例锁定；
 * 未安装时静默跳过并无感回退至系统默认字体
 */
export const loadLocalVariableFonts = async (): Promise<void> => {
  if (fontsInitialized || typeof FontFace === "undefined") return;
  if (typeof window === "undefined" || !window.api?.system?.getLocalVariableFonts) return;
  fontsInitialized = true;
  try {
    const fonts = await window.api.system.getLocalVariableFonts();
    if (!Array.isArray(fonts) || fonts.length === 0) return;

    await Promise.all(
      fonts.map(async (item) => {
        try {
          // 复制为独立 ArrayBuffer 以兼容 Electron IPC 传递的 Uint8Array
          const copy = new Uint8Array(item.buffer).buffer;
          const descriptors: FontFaceDescriptors = {
            weight: item.weight,
            style: "normal",
            display: "swap",
          };
          if (item.unicodeRange) {
            descriptors.unicodeRange = item.unicodeRange;
          }
          const face = new FontFace(item.family, copy, descriptors);
          await face.load();
          document.fonts.add(face);
        } catch (error) {
          console.warn(`注册可变字体 ${item.family} 失败:`, error);
        }
      }),
    );
  } catch (error) {
    console.warn("加载本地可变字体列表失败:", error);
  }
};
