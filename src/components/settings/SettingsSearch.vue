<script setup lang="ts">
import { searchSettings, type SettingSearchResult } from "@/settings/searchSettings";

const emit = defineEmits<{
  select: [categoryId: string, itemKey: string, parentKeys: string[]];
  "active-change": [active: boolean];
}>();

const { t, te } = useI18n();
const query = ref("");
const isFocused = ref(false);

const isSearchActive = computed(() => isFocused.value && query.value.trim().length > 0);

watch(isSearchActive, (v) => emit("active-change", v));

const results = computed(() =>
  searchSettings(
    query.value,
    (key) => t(key),
    (key) => te(key),
  ),
);

/**
 * 定位搜索结果并清空输入
 * @param r - 选中的设置项
 */
const handleSelect = (r: SettingSearchResult) => {
  emit("select", r.categoryId, r.itemKey, r.parentKeys);
  query.value = "";
};

const handleBlur = () => {
  setTimeout(() => (isFocused.value = false), 150);
};
</script>

<template>
  <div class="relative">
    <SInput
      v-model="query"
      :placeholder="t('settings.search')"
      round
      clearable
      @focus="isFocused = true"
      @blur="handleBlur"
    >
      <template #prefix>
        <IconMaterialSymbolsSearchRounded class="size-4 text-on-surface-variant/60" />
      </template>
    </SInput>

    <!-- 搜索结果 -->
    <Transition
      enter-active-class="transition-[opacity,transform] duration-220 ease-md-spatial"
      leave-active-class="transition-[opacity,transform] duration-150 ease-in"
      enter-from-class="opacity-0 -translate-y-1.5"
      leave-to-class="opacity-0 -translate-y-1.5"
    >
      <div
        v-if="isSearchActive"
        class="motion-enter absolute left-0 right-0 top-full mt-2 max-h-[calc(75vh-220px)] overflow-y-auto rounded-[22px] bg-surface-container-highest border border-solid border-outline-variant/25 shadow-md3-2 z-10 p-1.5"
      >
        <template v-if="results.length > 0">
          <div
            v-for="r in results"
            :key="`${r.categoryId}-${r.itemKey}`"
            class="flex flex-col px-3.5 py-2.5 rounded-2xl cursor-pointer transition-[background-color] duration-180 ease-md-effects hover:bg-secondary-container hover:text-on-secondary-container"
            @mousedown.prevent="handleSelect(r)"
          >
            <span class="text-[11px] font-bold text-primary">{{ r.categoryLabel }}</span>
            <span class="text-sm font-medium">{{ r.label }}</span>
            <span v-if="r.description" class="text-xs text-on-surface-variant/70 truncate">
              {{ r.description }}
            </span>
          </div>
        </template>
        <div v-else class="px-3 py-4 text-sm text-on-surface-variant/60 text-center">
          {{ t("common.noData") }}
        </div>
      </div>
    </Transition>
  </div>
</template>
