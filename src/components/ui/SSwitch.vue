<script setup lang="ts">
export interface SSwitchProps {
  modelValue?: boolean;
  disabled?: boolean;
  /** 是否为胶囊圆形（MD3E 默认胶囊形，false 时使用圆角矩形） */
  round?: boolean;
}

withDefaults(defineProps<SSwitchProps>(), {
  modelValue: false,
  disabled: false,
  round: true,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();
</script>

<template>
  <SwitchRoot
    :model-value="modelValue"
    :disabled="disabled"
    class="group relative inline-flex items-center w-12 h-7 shrink-0 border-2 border-solid p-0 cursor-pointer outline-none transition-[background-color,border-color] duration-260 ease-md-effects disabled:opacity-40 disabled:cursor-not-allowed"
    :class="[
      modelValue
        ? 'bg-primary border-primary hover:bg-primary/90'
        : 'bg-surface-container-highest border-outline hover:border-on-surface-variant',
      round ? 'rounded-full' : 'rounded-xl',
    ]"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <SwitchThumb
      class="flex items-center justify-center pointer-events-none transition-[transform,width,height,background-color] duration-300 ease-md-spatial"
      :class="[
        modelValue
          ? 'size-5.5 bg-on-primary text-primary translate-x-[21px] group-active:scale-110'
          : 'size-4 bg-outline text-transparent translate-x-1 group-hover:bg-on-surface-variant group-active:size-5 group-active:translate-x-0.5',
        round ? 'rounded-full' : 'rounded-md',
      ]"
    >
      <IconMaterialSymbolsCheckRounded
        v-if="modelValue"
        class="size-3.5 transition-transform duration-200 ease-md-spatial"
      />
    </SwitchThumb>
  </SwitchRoot>
</template>
