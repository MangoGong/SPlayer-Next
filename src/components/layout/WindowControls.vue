<script setup lang="ts">
import { useWindowControls } from "@/composables/useWindowControls";

const props = defineProps<{
  /** 使用 cover 主题 */
  cover?: boolean;
  /** 直接退出 */
  directQuit?: boolean;
}>();

const { isMaximized, isBorderless, decorationStyle, minimize, toggleMaximize, close, quit } =
  useWindowControls();

const onClose = (): void => {
  props.directQuit ? quit() : close();
};
</script>

<template>
  <div
    v-if="isBorderless"
    :class="[
      'win-controls flex items-center gap-2 shrink-0 app-no-drag',
      `deco-${decorationStyle.style}`,
      `shape-${decorationStyle.buttonShape}`,
      { bold: decorationStyle.boldIcons, 'is-cover': cover },
    ]"
  >
    <button
      type="button"
      class="win-ctrl-btn"
      :title="isMaximized ? undefined : undefined"
      aria-label="最小化"
      @click="minimize"
    >
      <svg
        v-if="decorationStyle.style === 'breeze'"
        viewBox="0 0 18 18"
        width="15"
        height="15"
        aria-hidden="true"
      >
        <path d="M4.5 7.25L9 11.75L13.5 7.25" />
      </svg>
      <svg v-else viewBox="0 0 18 18" width="14" height="14" aria-hidden="true">
        <path d="M4.25 9.25H13.75" />
      </svg>
    </button>

    <button
      type="button"
      class="win-ctrl-btn"
      :aria-label="isMaximized ? '还原' : '最大化'"
      @click="toggleMaximize"
    >
      <template v-if="decorationStyle.style === 'breeze'">
        <svg v-if="!isMaximized" viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">
          <path d="M4.5 11L9 6.5L13.5 11" />
        </svg>
        <svg v-else viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">
          <path d="M9 4.5L13.5 9L9 13.5L4.5 9Z" />
        </svg>
      </template>
      <template v-else>
        <svg v-if="!isMaximized" viewBox="0 0 18 18" width="13" height="13" aria-hidden="true">
          <rect x="4" y="4" width="10" height="10" rx="2.4" />
        </svg>
        <svg v-else viewBox="0 0 18 18" width="13" height="13" aria-hidden="true">
          <rect x="3.5" y="6" width="8.5" height="8.5" rx="2" />
          <path
            d="M6.5 6V5.5C6.5 4.4 7.4 3.5 8.5 3.5H12.5C13.6 3.5 14.5 4.4 14.5 5.5V9.5C14.5 10.6 13.6 11.5 12.5 11.5H12"
          />
        </svg>
      </template>
    </button>

    <button type="button" class="win-ctrl-btn win-ctrl-close" aria-label="关闭" @click="onClose">
      <svg viewBox="0 0 18 18" width="14" height="14" aria-hidden="true">
        <path d="M5.25 5.25L12.75 12.75M12.75 5.25L5.25 12.75" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.win-ctrl-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 9999px;
  background-color: rgb(var(--s-surface-container-high) / 0.85);
  color: rgb(var(--s-on-surface));
  cursor: pointer;
  outline: none;
  transition:
    background-color 0.2s var(--md-spring-effects),
    color 0.2s var(--md-spring-effects),
    transform 0.24s var(--md-spring-fast),
    border-radius 0.26s var(--md-spring-spatial);
}

.win-controls.shape-circle .win-ctrl-btn {
  width: 34px;
  height: 34px;
}

.win-controls.is-cover .win-ctrl-btn {
  background-color: rgb(var(--s-cover) / 0.12);
  color: rgb(var(--s-cover));
}

.win-ctrl-btn::before {
  content: "";
  position: absolute;
  inset: -8px -4px;
}

.win-ctrl-close::before {
  right: -10px;
}

.win-ctrl-btn svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.win-controls.bold .win-ctrl-btn svg {
  stroke-width: 1.85;
}

.win-ctrl-btn:hover {
  background-color: rgb(var(--s-secondary-container));
  color: rgb(var(--s-on-secondary-container));
}

.win-controls.is-cover .win-ctrl-btn:hover {
  background-color: rgb(var(--s-cover) / 0.24);
  color: rgb(var(--s-cover));
}

.win-ctrl-btn:active {
  transform: scale(0.9);
  border-radius: 10px;
}

.win-ctrl-close:hover {
  background-color: rgb(var(--s-error));
  color: rgb(var(--s-on-error));
}

.win-controls.is-cover .win-ctrl-close:hover {
  background-color: rgb(220 38 38 / 0.9);
  color: #fff;
}
</style>
