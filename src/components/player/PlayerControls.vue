<script setup lang="ts">
import { useStatusStore } from "@/stores/status";
import { useMediaStore } from "@/stores/media";
import * as player from "@/core/player";

withDefaults(
  defineProps<{
    /** 紧凑模式 */
    compact?: boolean;
  }>(),
  { compact: false },
);

const status = useStatusStore();
const media = useMediaStore();
const { isPlaying, isLoading, repeatMode, shuffleMode, heartMode, fmMode } = storeToRefs(status);

const hasTrack = computed(() => !!media.track);
</script>

<template>
  <div class="flex items-center" :class="compact ? 'gap-0.5' : 'gap-2.5'">
    <SButton
      class="will-change-transform"
      type="primary"
      variant="ghost"
      circle
      ripple
      :size="compact ? 34 : 38"
      @click="
        fmMode
          ? player.dislikeFmTrack()
          : heartMode
            ? player.exitHeartMode()
            : player.toggleShuffleMode()
      "
    >
      <template #icon>
        <IconMaterialSymbolsHeartBrokenRounded v-if="fmMode" />
        <IconSpHeartMode v-else-if="heartMode" />
        <IconMaterialSymbolsShuffleRounded v-else-if="shuffleMode === 'on'" />
        <IconSpPlayOrder v-else />
      </template>
    </SButton>
    <SButton
      class="will-change-transform"
      type="primary"
      variant="ghost"
      circle
      ripple
      :size="compact ? 36 : 40"
      :disabled="!hasTrack || fmMode"
      @click="player.prevTrack()"
    >
      <template #icon><IconMaterialSymbolsSkipPreviousRounded /></template>
    </SButton>
    <!-- MD3E 标志性形变播放主按钮：播放态圆角方形 ↔ 暂停态圆形 -->
    <SButton
      type="primary"
      variant="filled"
      ripple
      :class="[
        compact ? 'mx-0.5 w-10 h-10 !p-0' : 'mx-1 w-11 h-11 !p-0',
        isPlaying ? '!rounded-[14px]' : compact ? '!rounded-[20px]' : '!rounded-[22px]',
        'shadow-md3-1 will-change-transform',
      ]"
      :icon-size="compact ? 22 : 24"
      :loading="isLoading"
      :disabled="!hasTrack && !isLoading"
      @click="player.togglePlay()"
    >
      <template #icon>
        <SIconSwap :active="isPlaying">
          <template #on><IconMaterialSymbolsPauseRounded /></template>
          <template #off><IconMaterialSymbolsPlayArrowRounded /></template>
        </SIconSwap>
      </template>
    </SButton>
    <SButton
      class="will-change-transform"
      type="primary"
      variant="ghost"
      circle
      ripple
      :size="compact ? 36 : 40"
      :disabled="!hasTrack"
      @click="player.nextTrack()"
    >
      <template #icon><IconMaterialSymbolsSkipNextRounded /></template>
    </SButton>
    <SButton
      class="will-change-transform"
      :type="fmMode ? 'default' : 'primary'"
      variant="ghost"
      circle
      ripple
      :size="compact ? 34 : 38"
      :disabled="fmMode"
      @click="player.cycleRepeatMode()"
    >
      <template #icon>
        <IconMaterialSymbolsAllInclusiveRounded v-if="fmMode" />
        <IconMaterialSymbolsRepeatOneRounded v-else-if="repeatMode === 'one'" />
        <IconMaterialSymbolsRepeatRounded v-else />
      </template>
    </SButton>
  </div>
</template>
