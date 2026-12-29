<script setup lang="ts">
import { useSettingsDialog } from "@/settings/useSettingsDialog";
import { useWindowControls } from "@/composables/useWindowControls";
import { useThemeStore } from "@/stores/theme";
import { useUpdateStore } from "@/stores/update";
import type { DropdownMenuItem } from "@/components/ui/SDropdownMenu.vue";
import IconMaterialSymbolsLightModeRounded from "~icons/material-symbols/light-mode-rounded";
import IconMaterialSymbolsDarkModeRounded from "~icons/material-symbols/dark-mode-rounded";
import IconMaterialSymbolsContrastRounded from "~icons/material-symbols/contrast-rounded";
import IconMaterialSymbolsRefreshRounded from "~icons/material-symbols/refresh-rounded";
import IconMaterialSymbolsTerminalRounded from "~icons/material-symbols/terminal-rounded";
import IconMaterialSymbolsSettingsRounded from "~icons/material-symbols/settings-rounded";
import IconMaterialSymbolsZoomOutMapRounded from "~icons/material-symbols/zoom-out-map-rounded";

const router = useRouter();
const { t } = useI18n();
const { show: showSettings } = useSettingsDialog();
const theme = useThemeStore();
const update = useUpdateStore();
const { isBorderless } = useWindowControls();

/** 界面缩放弹窗开关 */
const uiZoomOpen = ref(false);

const themeIcon = computed(() => {
  if (theme.mode === "light") return IconMaterialSymbolsDarkModeRounded;
  if (theme.mode === "dark") return IconMaterialSymbolsContrastRounded;
  return IconMaterialSymbolsLightModeRounded;
});

const themeLabel = computed(() => {
  if (theme.mode === "light") return t("settings.themeMode.dark");
  if (theme.mode === "dark") return t("settings.themeMode.system");
  return t("settings.themeMode.light");
});

const menuItems = computed<DropdownMenuItem[]>(() => [
  {
    key: "theme",
    label: themeLabel.value,
    icon: themeIcon.value,
    disabled: theme.appearanceStyle === "image",
  },
  { key: "uiZoom", label: t("uiZoom.title"), icon: IconMaterialSymbolsZoomOutMapRounded },
  {
    key: "reload",
    label: t("nav.reload"),
    icon: IconMaterialSymbolsRefreshRounded,
    separator: true,
  },
  { key: "devtools", label: t("nav.devtools"), icon: IconMaterialSymbolsTerminalRounded },
  { key: "settings", label: t("nav.globalSettings"), icon: IconMaterialSymbolsSettingsRounded },
]);

const onMenuSelect = (key: string): void => {
  if (key === "theme") theme.cycleMode();
  else if (key === "reload") location.reload();
  else if (key === "devtools") window.api.system.toggleDevTools();
  else if (key === "uiZoom") uiZoomOpen.value = true;
  else if (key === "settings") showSettings();
};
</script>

<template>
  <div class="flex items-center justify-between flex-1 h-full min-w-0 app-drag-region">
    <!-- 左侧 -->
    <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
      <!-- MD3E 胶囊连体导航按钮组 -->
      <div
        class="app-no-drag shrink-0 inline-flex items-center gap-0.5 p-0.5 rounded-full bg-surface-container-high/80"
      >
        <SButton
          class="shrink-0 !rounded-l-full !rounded-r-md"
          variant="ghost"
          :size="34"
          :icon-size="22"
          @click="router.back()"
        >
          <template #icon><IconMaterialSymbolsChevronLeftRounded /></template>
        </SButton>
        <SButton
          class="shrink-0 !rounded-r-full !rounded-l-md"
          variant="ghost"
          :size="34"
          :icon-size="22"
          @click="router.forward()"
        >
          <template #icon><IconMaterialSymbolsChevronRightRounded /></template>
        </SButton>
      </div>
      <NavSearch />
      <SButton
        v-if="update.hasUpdate"
        class="app-no-drag shrink-0 lt-md:hidden"
        variant="tertiary"
        circle
        :size="38"
        :icon-size="20"
        :title="t('update.dialogTitle')"
        @click="update.openDialog()"
      >
        <template #icon><IconMaterialSymbolsArrowCircleUpRounded /></template>
      </SButton>
    </div>
    <!-- 中间 -->
    <div class="flex-1 h-full min-w-4" />
    <!-- 右侧 -->
    <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
      <NavUser />
      <SDropdownMenu :items="menuItems" @select="onMenuSelect">
        <template #trigger>
          <SButton
            class="app-no-drag shrink-0"
            variant="tertiary"
            circle
            :size="38"
            :icon-size="20"
          >
            <template #icon><IconMaterialSymbolsSettingsRounded /></template>
          </SButton>
        </template>
      </SDropdownMenu>
      <SDivider v-if="isBorderless" vertical />
      <WindowControls />
    </div>
    <UiZoomDialog v-model:open="uiZoomOpen" />
  </div>
</template>
