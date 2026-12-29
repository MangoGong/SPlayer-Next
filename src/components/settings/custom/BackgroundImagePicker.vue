<script setup lang="ts">
import { useThemeStore } from "@/stores/theme";
import IconMaterialSymbolsImageRounded from "~icons/material-symbols/image-rounded";
import IconMaterialSymbolsAddPhotoAlternateRounded from "~icons/material-symbols/add-photo-alternate-rounded";
import IconMaterialSymbolsCloseRounded from "~icons/material-symbols/close-rounded";

defineOptions({ inheritAttrs: false });

const { t } = useI18n();
const theme = useThemeStore();

const picking = ref(false);

/** 选图 */
const handlePick = async (): Promise<void> => {
  if (picking.value) return;
  picking.value = true;
  try {
    const url = await window.api.theme.pickBackgroundImage();
    if (url) theme.imageBackground.src = url;
  } finally {
    picking.value = false;
  }
};

/** 清除 */
const handleClear = (): void => {
  theme.imageBackground.src = "";
  void window.api.theme.clearBackgroundImages();
};
</script>

<template>
  <div class="flex items-center gap-3">
    <!-- 横向预览（背景图基本都是横屏，正方形会过度裁剪） -->
    <div
      class="w-24 h-14 shrink-0 rounded-lg border border-solid border-outline-variant/30 overflow-hidden bg-on-surface/5 flex items-center justify-center"
    >
      <img
        v-if="theme.imageBackground.src"
        :src="theme.imageBackground.src"
        class="w-full h-full object-cover"
        draggable="false"
        alt=""
      />
      <IconMaterialSymbolsImageRounded v-else class="size-6 text-on-surface-variant/50" />
    </div>
    <SButton
      variant="secondary"
      size="small"
      circle
      :loading="picking"
      :title="
        theme.imageBackground.src
          ? t('settings.backgroundImage.replace')
          : t('settings.backgroundImage.select')
      "
      @click="handlePick"
    >
      <template #icon><IconMaterialSymbolsAddPhotoAlternateRounded /></template>
    </SButton>
    <SButton
      v-if="theme.imageBackground.src"
      variant="ghost"
      size="small"
      circle
      :title="t('settings.backgroundImage.clear')"
      @click="handleClear"
    >
      <template #icon><IconMaterialSymbolsCloseRounded /></template>
    </SButton>
  </div>
</template>
