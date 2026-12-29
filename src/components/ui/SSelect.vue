<script setup lang="ts">
import type { StyleValue } from "vue";
import { usePopupZIndex } from "@/composables/useZIndex";

export interface SSelectOption {
  value: string | number | boolean;
  label: string;
  /** 单条选项的内联样式 */
  style?: StyleValue;
}

export interface SSelectProps {
  modelValue?: string | number | boolean;
  options?: SSelectOption[];
  disabled?: boolean;
  placeholder?: string;
  /** 全圆角胶囊形 */
  round?: boolean;
}

const props = withDefaults(defineProps<SSelectProps>(), {
  options: () => [],
  disabled: false,
  placeholder: "",
  round: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: string | number | boolean];
}>();

const { zIndex, onOpenChange } = usePopupZIndex();

const selectedLabel = computed(
  () => props.options.find((o) => o.value === props.modelValue)?.label ?? props.placeholder,
);

const handleChange = (val: string) => {
  const opt = props.options.find((o) => String(o.value) === val);
  emit("update:modelValue", opt?.value ?? val);
};
</script>

<template>
  <SelectRoot
    :model-value="String(modelValue)"
    :disabled="disabled"
    @update:model-value="handleChange"
    @update:open="onOpenChange"
  >
    <SelectTrigger
      class="group flex w-full items-center justify-between gap-2 h-9 px-3.5 text-sm text-on-surface bg-surface-container-high border border-solid border-outline-variant/30 cursor-pointer outline-none focus-visible:outline-none transition-[border-color,background-color,box-shadow,opacity] duration-220 ease-md-effects hover:bg-surface-container-highest hover:border-outline/50 data-[state=open]:border-primary data-[state=open]:ring-2 data-[state=open]:ring-primary/25 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
      :class="round ? 'rounded-full' : 'rounded-xl'"
    >
      <SelectValue class="min-w-0 truncate">
        <span class="truncate">{{ selectedLabel }}</span>
      </SelectValue>
      <SelectIcon as-child>
        <IconMaterialSymbolsKeyboardArrowDownRounded
          class="size-4 text-on-surface-variant shrink-0 transition-transform duration-240 ease-md-spatial group-data-[state=open]:rotate-180"
        />
      </SelectIcon>
    </SelectTrigger>

    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="6"
        :collision-padding="12"
        :style="{ zIndex }"
        class="max-h-60 w-[var(--reka-select-trigger-width)] overflow-hidden rounded-[20px] bg-surface-container-highest border border-solid border-outline-variant/25 shadow-md3-2 data-[state=open]:animate-select-in data-[state=closed]:animate-select-out"
      >
        <SelectViewport class="p-1.5">
          <SelectItem
            v-for="opt in options"
            :key="String(opt.value)"
            :value="String(opt.value)"
            :title="opt.label"
            :style="opt.style"
            class="relative flex items-center h-9 px-3 pr-8 text-sm rounded-xl cursor-pointer outline-none focus-visible:outline-none transition-[background-color,color] duration-180 ease-md-effects data-[highlighted]:bg-secondary-container/75 data-[highlighted]:text-on-secondary-container"
            :class="
              opt.value === modelValue
                ? 'bg-secondary-container text-on-secondary-container font-semibold'
                : 'text-on-surface'
            "
          >
            <SelectItemText class="truncate">{{ opt.label }}</SelectItemText>
            <SelectItemIndicator class="absolute right-2.5">
              <IconMaterialSymbolsCheckRounded class="size-4 text-primary" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
