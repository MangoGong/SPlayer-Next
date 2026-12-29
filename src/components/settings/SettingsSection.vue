<script setup lang="ts">
import type { SettingSection } from "@/types/settings-schema";

const props = withDefaults(
  defineProps<{
    section: SettingSection;
    highlightKey?: string;
    /** 全局动画起始索引 */
    startIndex?: number;
  }>(),
  { startIndex: 0 },
);

const { t } = useI18n();

const isSectionVisible = computed(() => {
  if (props.section.visible && !props.section.visible()) return false;
  return true;
});

const visibleItems = computed(() => {
  if (!isSectionVisible.value) return [];
  return props.section.items.filter((item) => !item.visible || item.visible());
});

/** 非响应式：首屏之后因可见条件新出现的项不再播放入场动画，与子项展开一致 */
let entered = false;
onMounted(() => (entered = true));

/**
 * 计算设置项在 MD3E 分组圆角列表中的位置
 * @param index - 项在可见列表中的索引
 * @param total - 可见列表总长度
 * @returns 分组位置标识
 */
const getGroupPosition = (index: number, total: number): "single" | "first" | "middle" | "last" => {
  if (total <= 1) return "single";
  if (index === 0) return "first";
  if (index === total - 1) return "last";
  return "middle";
};

const itemStyle = (i: number) => {
  const d = props.highlightKey ? "0s" : `${Math.min(props.startIndex + i, 15) * 0.03}s`;
  return {
    animationDelay: d,
    animationFillMode: "backwards" as const,
  };
};
</script>

<template>
  <div v-if="isSectionVisible && visibleItems.length > 0" class="mb-7 last:mb-0">
    <h3
      class="animate-slide-in-item flex items-center gap-2 text-sm font-bold tracking-wide text-primary mb-2.5 px-2"
      :style="itemStyle(0)"
    >
      {{ t(`settings.section.${section.id}`) }}
      <STag v-if="section.tag" :type="section.tag.type ?? 'primary'" size="small" class="ml-1">
        {{ section.tag.text }}
      </STag>
    </h3>
    <div class="flex flex-col gap-0.75">
      <SettingsItem
        v-for="(item, i) in visibleItems"
        :key="item.key"
        :item="item"
        :highlight-key="highlightKey"
        :group-position="getGroupPosition(i, visibleItems.length)"
        :class="{ 'animate-slide-in-item': !entered }"
        :style="itemStyle(i + 1)"
      />
    </div>
  </div>
</template>
