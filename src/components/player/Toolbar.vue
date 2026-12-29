<script setup lang="ts">
import type { DropdownMenuItem } from "@/components/ui/SDropdownMenu.vue";
import { useStatusStore } from "@/stores/status";
import { useSettingsStore } from "@/stores/settings";
import * as player from "@/core/player";
import { VOLUME_STEP, volumeGainToPosition, volumePositionToGain } from "@/utils/volume";
import IconMaterialSymbolsTuneRounded from "~icons/material-symbols/tune-rounded";
import IconMaterialSymbolsMicRounded from "~icons/material-symbols/mic-rounded";
import IconMaterialSymbolsSpeedRounded from "~icons/material-symbols/speed-rounded";
import IconMaterialSymbolsMoreVertRounded from "~icons/material-symbols/more-vert-rounded";
import IconMaterialSymbolsScheduleRounded from "~icons/material-symbols/schedule-rounded";
import IconMaterialSymbolsRepeatRounded from "~icons/material-symbols/repeat-rounded";
import IconMaterialSymbolsRadioRounded from "~icons/material-symbols/radio-rounded";
import IconMaterialSymbolsGraphicEqRounded from "~icons/material-symbols/graphic-eq-rounded";

const props = withDefaults(
  defineProps<{
    /** 是否使用封面主题 */
    cover?: boolean;
  }>(),
  { cover: false },
);

const { t } = useI18n();
const status = useStatusStore();
const settings = useSettingsStore();
const { isDesktopLyricOpen } = storeToRefs(settings);

const buttonType = computed<"default" | "cover">(() => (props.cover ? "cover" : "default"));
const mutedClass = computed(() => (props.cover ? "text-cover/50" : "text-on-surface-variant"));

const lyricButtonType = computed(() =>
  isDesktopLyricOpen.value ? (props.cover ? "cover" : "primary") : buttonType.value,
);

const volumePosition = computed(() => volumeGainToPosition(status.volume));
const volumePercent = computed(() => Math.round(volumePosition.value * 100));

/** 静音前的音量，用于解除静音时恢复 */
const lastVolume = ref(status.volume || 0.7);

const onVolumeWheel = (e: WheelEvent): void => {
  const delta = e.deltaY < 0 ? VOLUME_STEP : -VOLUME_STEP;
  player.setVolume(volumePositionToGain(volumePosition.value + delta));
};

const toggleMute = (): void => {
  if (status.volume > 0) {
    lastVolume.value = status.volume;
    player.setVolume(0);
  } else {
    player.setVolume(lastVolume.value || 0.7);
  }
};

const toggleDesktopLyric = (): void => {
  window.api.window.toggleDesktopLyric().catch(() => {});
};

const equalizerOpen = ref(false);
const speedOpen = ref(false);
const autoCloseOpen = ref(false);
const abLoopOpen = ref(false);
const fmModeOpen = ref(false);

const moreMenuItems = computed<DropdownMenuItem[]>(() => [
  { key: "audioInfo", label: t("quality.outputInfo"), icon: IconMaterialSymbolsGraphicEqRounded },
  { key: "equalizer", label: t("equalizer.title"), icon: IconMaterialSymbolsTuneRounded },
  {
    key: "vocalBalance",
    label: t("settings.section.vocalBalance"),
    icon: IconMaterialSymbolsMicRounded,
    show: settings.system.system.vocalSeparationEnabled,
  },
  { key: "speed", label: t("speed.title"), icon: IconMaterialSymbolsSpeedRounded },
  { key: "abLoop", label: t("abLoop.title"), icon: IconMaterialSymbolsRepeatRounded },
  { key: "autoClose", label: t("autoClose.title"), icon: IconMaterialSymbolsScheduleRounded },
]);

/**
 * 打开播放工具菜单中选择的面板
 * @param key - 菜单项标识
 */
const onMoreMenuSelect = (key: string): void => {
  if (key === "audioInfo") status.audioInfoOpen = true;
  else if (key === "equalizer") equalizerOpen.value = true;
  else if (key === "vocalBalance") status.vocalBalanceOpen = true;
  else if (key === "speed") speedOpen.value = true;
  else if (key === "abLoop") abLoopOpen.value = true;
  else if (key === "autoClose") autoCloseOpen.value = true;
};
</script>

<template>
  <div class="flex items-center gap-1">
    <!-- 在线音质 -->
    <div v-if="settings.appearance.showQualitySwitch" class="contents lt-md:hidden">
      <QualityControl :cover="cover" />
    </div>
    <div class="contents lt-xs:hidden">
      <SPopover trigger="hover" side="top" :cover="cover" content-class="px-3 pb-2 pt-3">
        <template #trigger>
          <SButton
            :type="buttonType"
            variant="ghost"
            circle
            size="large"
            :class="mutedClass"
            @click="toggleMute"
            @wheel.prevent="onVolumeWheel"
          >
            <template #icon>
              <IconMaterialSymbolsVolumeOffRounded v-if="volumePercent === 0" />
              <IconMaterialSymbolsVolumeDownRounded v-else-if="volumePercent < 50" />
              <IconMaterialSymbolsVolumeUpRounded v-else />
            </template>
          </SButton>
        </template>
        <div class="flex flex-col items-center w-7" @wheel.prevent="onVolumeWheel">
          <div class="h-30">
            <SSlider
              :model-value="volumePosition"
              :min="0"
              :max="1"
              :step="0.01"
              :thumb-size="15"
              :track-height="5"
              :cover="cover"
              vertical
              @change="player.setVolume(volumePositionToGain($event))"
            />
          </div>
          <span class="text-xs tabular-nums mt-2">{{ volumePercent }}%</span>
        </div>
      </SPopover>
    </div>
    <SButton
      :type="lyricButtonType"
      :variant="isDesktopLyricOpen ? 'tertiary' : 'ghost'"
      circle
      size="large"
      :class="isDesktopLyricOpen ? undefined : mutedClass"
      @click="toggleDesktopLyric"
    >
      <template #icon><IconMaterialSymbolsSubtitlesRounded /></template>
    </SButton>
    <!-- 私人 FM 模式调整 -->
    <SButton
      v-if="status.fmMode"
      :type="buttonType"
      :variant="fmModeOpen ? 'tertiary' : 'ghost'"
      circle
      size="large"
      :class="fmModeOpen ? undefined : mutedClass"
      :title="t('player.fm.modeTooltip')"
      @click="fmModeOpen = true"
    >
      <template #icon><IconMaterialSymbolsRadioRounded /></template>
    </SButton>
    <!-- 全屏播放器内播放列表 -->
    <SButton
      v-else-if="cover"
      :type="buttonType"
      :variant="status.fullQueueOpen ? 'tertiary' : 'ghost'"
      circle
      size="large"
      :class="status.fullQueueOpen ? undefined : mutedClass"
      @click="status.fullQueueOpen = !status.fullQueueOpen"
    >
      <template #icon><IconMaterialSymbolsQueueMusicRounded /></template>
    </SButton>
    <!-- 常规播放列表气泡 -->
    <div v-else class="contents lt-xs:hidden">
      <SPopover
        v-model:open="status.outerQueueOpen"
        trigger="click"
        side="top"
        :side-offset="12"
        content-class="!p-0 w-72 h-[min(60vh,520px)] overflow-hidden"
      >
        <template #trigger>
          <SButton
            :type="status.outerQueueOpen ? 'primary' : buttonType"
            :variant="status.outerQueueOpen ? 'tertiary' : 'ghost'"
            circle
            size="large"
            :class="status.outerQueueOpen ? undefined : mutedClass"
          >
            <template #icon><IconMaterialSymbolsQueueMusicRounded /></template>
          </SButton>
        </template>
        <QueuePopover @close="status.outerQueueOpen = false" />
      </SPopover>
    </div>
    <SDropdownMenu
      :items="moreMenuItems"
      side="top"
      align="end"
      :cover="cover"
      @select="onMoreMenuSelect"
    >
      <template #trigger>
        <SButton :type="buttonType" variant="ghost" circle size="large" :class="mutedClass">
          <template #icon><IconMaterialSymbolsMoreVertRounded /></template>
        </SButton>
      </template>
    </SDropdownMenu>
    <EqualizerDialog v-model:open="equalizerOpen" />
    <SpeedDialog v-model:open="speedOpen" />
    <AbLoopDialog v-model:open="abLoopOpen" />
    <AutoCloseDialog v-model:open="autoCloseOpen" />
    <FmModeDialog v-model:open="fmModeOpen" />
  </div>
</template>
