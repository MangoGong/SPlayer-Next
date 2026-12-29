<script setup lang="ts">
import { useStatusStore } from "@/stores/status";
import { useMediaStore } from "@/stores/media";
import { useSettingsStore } from "@/stores/settings";
import { usePlaybackTime } from "@/composables/usePlaybackTime";
import { getCurrentTime } from "@/services/playback";
import Lyrics from "@/components/player/Lyrics/index.vue";
import * as player from "@/core/player";
import { useFullPlayer } from "../context";

const props = defineProps<{
  /** 当前布局下歌词区域是否可见 */
  visible: boolean;
}>();

const status = useStatusStore();
const media = useMediaStore();
const settings = useSettingsStore();
const { lyricMounted, contentActive, onLyricReady } = useFullPlayer();

const lyricRef = ref<InstanceType<typeof Lyrics>>();
const initialLyricTimeMs = ref(0);
const hasLyric = computed(() => media.parsedLyric.length > 0 || media.lyricLoading);

/**
 * 读取叠加单曲偏移后的歌词时间
 * @returns 歌词时间（毫秒）
 */
const lyricTimeMs = (): number => getCurrentTime() + status.lyricOffsetMs;

const { start: startTick, stop: stopTick } = usePlaybackTime((currentMs) => {
  if (!status.trackLoading && !media.lyricLoading) {
    lyricRef.value?.setCurrentTime(currentMs + status.lyricOffsetMs, player.isSeeking());
  }
});

/** 仅在歌词实际可见时推送时间并运行渲染器 */
const syncActivity = (): void => {
  if (lyricMounted.value && contentActive.value && props.visible) {
    lyricRef.value?.setCurrentTime(lyricTimeMs(), true);
    lyricRef.value?.resume();
    startTick();
  } else {
    stopTick();
    lyricRef.value?.freeze();
  }
};

watch([lyricMounted, contentActive, () => props.visible], syncActivity, { flush: "post" });

/** 引擎完成首次布局后同步运行状态并通知壳层 */
const onReady = (): void => {
  syncActivity();
  onLyricReady();
};

// 挂载前记录初始时间；布局切换重建时同样生效。无歌词时引擎不会挂载，直接按就绪处理
watch(
  lyricMounted,
  (mounted) => {
    if (!mounted) return;
    initialLyricTimeMs.value = lyricTimeMs();
    if (!hasLyric.value) onLyricReady();
  },
  { immediate: true },
);

watch(hasLyric, (value) => {
  if (!lyricMounted.value) return;
  if (value) {
    initialLyricTimeMs.value = lyricTimeMs();
    return;
  }
  onLyricReady();
});

// 歌词变化时先推送精确时间
watch(
  () => media.parsedLyric,
  () => lyricRef.value?.setCurrentTime(lyricTimeMs()),
);

// 切换歌词引擎时，重新计算初始并推送时间
watch(
  () => settings.lyric.engine,
  () => {
    initialLyricTimeMs.value = lyricTimeMs();
    nextTick(syncActivity);
  },
);

const handleLyricSeek = async (timeMs: number): Promise<void> => {
  await player.seek(timeMs);
  if (!status.isPlaying) await player.play();
};

const lyricFontSize = computed(() =>
  settings.lyric.adaptiveFontSize
    ? `calc(${settings.lyric.fontSize} / 1080 * 100vh)`
    : `${settings.lyric.fontSize}px`,
);

const lyricSubFontSize = computed(() => {
  if (settings.lyric.translationFontSizeFollowMain) return "max(0.5em, 12px)";
  return settings.lyric.adaptiveFontSize
    ? `max(12px, calc(${settings.lyric.translationFontSize} / 1080 * 100vh))`
    : `${settings.lyric.translationFontSize}px`;
});
/** 默认歌词字体回退链（优先可变 Inter 与 Noto Sans SC/JP，保持苹果歌词视觉质感） */
const DEFAULT_LYRIC_FONT =
  '"MD3-Inter-VF", "Inter", "MD3-NotoSansSC-VF", "Noto Sans SC", "MD3-NotoSansJP-VF", "Noto Sans JP", sans-serif';

/** 日文歌词默认回退链（优先可变日文字体，缺字时回退至可变简体字体保持字重一致） */
const DEFAULT_LYRIC_FONT_JA =
  '"MD3-Inter-VF", "Inter", "MD3-NotoSansJP-VF", "Noto Sans JP", "MD3-NotoSansSC-VF", "Noto Sans SC", sans-serif';

/** 韩文歌词默认回退链（缺字时回退至可变 CJK 字体保持字重一致） */
const DEFAULT_LYRIC_FONT_KO =
  '"MD3-Inter-VF", "Inter", "Noto Sans CJK KR", "Noto Sans KR", "MD3-NotoSansSC-VF", "Noto Sans SC", "MD3-NotoSansJP-VF", "Noto Sans JP", sans-serif';

const lyricFontFamily = computed(() => settings.lyric.fontFamily || DEFAULT_LYRIC_FONT);

const lyricFontJa = computed(
  () =>
    settings.lyric.fontFamilyJapanese ||
    (settings.lyric.fontFamily ? undefined : DEFAULT_LYRIC_FONT_JA),
);

const lyricFontKo = computed(
  () =>
    settings.lyric.fontFamilyKorean ||
    (settings.lyric.fontFamily ? undefined : DEFAULT_LYRIC_FONT_KO),
);

const lyricFontVariation = computed(() => `"wght" ${settings.lyric.fontWeight}`);
</script>

<template>
  <!-- 字号设在外层，让布局插入的头部信息与歌词同比缩放 -->
  <div class="relative flex-1 min-h-0 flex flex-col" :style="{ fontSize: lyricFontSize }">
    <slot name="header" />
    <div
      data-player-layout="lyric"
      class="lyric-area relative flex-1 min-h-0"
      :style="{
        '--lp-credit-opacity': '1',
        '--lp-sub-font-size': lyricSubFontSize,
        fontWeight: String(settings.lyric.fontWeight),
        fontVariationSettings: lyricFontVariation,
        fontFamily: lyricFontFamily,
        '--lyric-font-zh': settings.lyric.fontFamilyChinese || undefined,
        '--lyric-font-ja': lyricFontJa,
        '--lyric-font-ko': lyricFontKo,
        '--lyric-font-latin': settings.lyric.fontFamilyLatin || undefined,
        mixBlendMode: settings.lyric.lyricBlendMode,
      }"
    >
      <Lyrics
        v-if="lyricMounted && hasLyric"
        ref="lyricRef"
        :lyric-lines="media.parsedLyric"
        :initial-time="initialLyricTimeMs"
        :playing="status.isPlaying"
        @seek="handleLyricSeek"
        @ready="onReady"
      />
      <div
        v-else-if="lyricMounted"
        class="w-full h-full flex items-center justify-center text-cover/30"
      >
        暂无歌词
      </div>
    </div>
  </div>
</template>

<style scoped>
.lyric-area {
  filter: drop-shadow(0px 4px 6px rgba(0, 0, 0, 0.2));
  mask: linear-gradient(
    180deg,
    hsla(0, 0%, 100%, 0) 0,
    hsla(0, 0%, 100%, 0.6) 5%,
    #fff 10%,
    #fff 75%,
    hsla(0, 0%, 100%, 0.6) 85%,
    hsla(0, 0%, 100%, 0)
  );
}
</style>
