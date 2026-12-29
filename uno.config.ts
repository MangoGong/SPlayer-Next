import { defineConfig, presetWind3, presetIcons } from "unocss";

export default defineConfig({
  presets: [presetWind3(), presetIcons()],
  shortcuts: {
    // 玻璃感面板
    "glass-panel": "bg-surface-container-high/82 backdrop-blur-2xl backdrop-saturate-150",
    // 表单控件底色
    "bg-field": "bg-surface-container-high/75",
    // MD3E 表达力层级阴影
    "shadow-md3-1": "[box-shadow:var(--md-elevation-1)]",
    "shadow-md3-2": "[box-shadow:var(--md-elevation-2)]",
    "shadow-md3-3": "[box-shadow:var(--md-elevation-3)]",
    // MD3E 弹性动效曲线
    "ease-md-spatial": "[transition-timing-function:var(--md-spring-spatial)]",
    "ease-md-fast": "[transition-timing-function:var(--md-spring-fast)]",
    "ease-md-effects": "[transition-timing-function:var(--md-spring-effects)]",
  },
  theme: {
    breakpoints: {
      xs: "560px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      compact: "1024px",
      sidebar: "1200px",
      xl: "1280px",
      "2xl": "1536px",
    },
    fontFamily: {
      logo: "logo",
      sans: "var(--user-font, var(--app-font))",
    },
    animation: {
      keyframes: {
        "popover-in":
          "{ from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }",
        "popover-out":
          "{ from { opacity: 1; transform: translateY(0) } to { opacity: 0; transform: translateY(6px) } }",
        "overlay-in": "{ from { opacity: 0 } to { opacity: 1 } }",
        "overlay-out": "{ from { opacity: 1 } to { opacity: 0 } }",
        "dialog-in":
          "{ from { opacity: 0; transform: translate(-50%, -50%) scale(0.96) } to { opacity: 1; transform: translate(-50%, -50%) scale(1) } }",
        "dialog-out":
          "{ from { opacity: 1; transform: translate(-50%, -50%) scale(1) } to { opacity: 0; transform: translate(-50%, -50%) scale(0.96) } }",
        "dialog-in-top":
          "{ from { opacity: 0; transform: translateX(-50%) scale(0.96) } to { opacity: 1; transform: translateX(-50%) scale(1) } }",
        "dialog-out-top":
          "{ from { opacity: 1; transform: translateX(-50%) scale(1) } to { opacity: 0; transform: translateX(-50%) scale(0.96) } }",
        "panel-in":
          "{ from { opacity: 0; transform: scale(0.97) } to { opacity: 1; transform: scale(1) } }",
        "panel-out":
          "{ from { opacity: 1; transform: scale(1) } to { opacity: 0; transform: scale(0.97) } }",
        "select-in":
          "{ from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: translateY(0) } }",
        "select-out":
          "{ from { opacity: 1; transform: translateY(0) } to { opacity: 0; transform: translateY(-4px) } }",
        "slide-in-item":
          "{ from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: translateY(0) } }",
        "fade-in": "{ from { opacity: 0 } to { opacity: 1 } }",
        "highlight-pulse":
          "{ 0%, 100% { box-shadow: 0 0 0 0 transparent } 25%, 75% { box-shadow: 0 0 0 3px rgb(var(--s-primary) / 0.3) } 50% { box-shadow: 0 0 0 3px rgb(var(--s-primary) / 0.15) } }",
        "drawer-in-right":
          "{ from { transform: translateX(100%) } to { transform: translateX(0) } }",
        "drawer-out-right":
          "{ from { transform: translateX(0) } to { transform: translateX(100%) } }",
        "drawer-in-left":
          "{ from { transform: translateX(-100%) } to { transform: translateX(0) } }",
        "drawer-out-left":
          "{ from { transform: translateX(0) } to { transform: translateX(-100%) } }",
      },
      durations: {
        "popover-in": "200ms",
        "popover-out": "150ms",
        "overlay-in": "200ms",
        "overlay-out": "150ms",
        "dialog-in": "200ms",
        "dialog-out": "150ms",
        "dialog-in-top": "200ms",
        "dialog-out-top": "150ms",
        "panel-in": "250ms",
        "panel-out": "150ms",
        "select-in": "150ms",
        "select-out": "100ms",
        "fade-in": "150ms",
        "slide-in-item": "250ms",
        "highlight-pulse": "2s",
        "drawer-in-right": "300ms",
        "drawer-out-right": "200ms",
        "drawer-in-left": "300ms",
        "drawer-out-left": "200ms",
      },
      timingFns: {
        "popover-in": "cubic-bezier(0.16, 1, 0.3, 1)",
        "popover-out": "ease-in",
        "overlay-in": "ease-out",
        "overlay-out": "ease-in",
        "dialog-in": "cubic-bezier(0.16, 1, 0.3, 1)",
        "dialog-out": "ease-in",
        "dialog-in-top": "cubic-bezier(0.16, 1, 0.3, 1)",
        "dialog-out-top": "ease-in",
        "panel-in": "cubic-bezier(0.16, 1, 0.3, 1)",
        "panel-out": "ease-in",
        "select-in": "cubic-bezier(0.16, 1, 0.3, 1)",
        "select-out": "ease-in",
        "fade-in": "ease-out",
        "slide-in-item": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
        "highlight-pulse": "ease-in-out",
        "drawer-in-right": "cubic-bezier(0.16, 1, 0.3, 1)",
        "drawer-out-right": "ease-in",
        "drawer-in-left": "cubic-bezier(0.16, 1, 0.3, 1)",
        "drawer-out-left": "ease-in",
      },
    },
    colors: {
      primary: "rgb(var(--s-primary) / <alpha-value>)",
      "primary-container": "rgb(var(--s-primary-container) / <alpha-value>)",
      "on-primary": "rgb(var(--s-on-primary) / <alpha-value>)",
      "on-primary-container": "rgb(var(--s-on-primary-container) / <alpha-value>)",
      secondary: "rgb(var(--s-secondary) / <alpha-value>)",
      "on-secondary": "rgb(var(--s-on-secondary) / <alpha-value>)",
      "secondary-container": "rgb(var(--s-secondary-container) / <alpha-value>)",
      "on-secondary-container": "rgb(var(--s-on-secondary-container) / <alpha-value>)",
      tertiary: "rgb(var(--s-tertiary) / <alpha-value>)",
      "on-tertiary": "rgb(var(--s-on-tertiary) / <alpha-value>)",
      "tertiary-container": "rgb(var(--s-tertiary-container) / <alpha-value>)",
      "on-tertiary-container": "rgb(var(--s-on-tertiary-container) / <alpha-value>)",
      surface: "rgb(var(--s-surface) / <alpha-value>)",
      "surface-dim": "rgb(var(--s-surface-dim) / <alpha-value>)",
      "surface-container-lowest": "rgb(var(--s-surface-container-lowest) / <alpha-value>)",
      "surface-container-low": "rgb(var(--s-surface-container-low) / <alpha-value>)",
      "surface-container": "rgb(var(--s-surface-container) / <alpha-value>)",
      "surface-container-high": "rgb(var(--s-surface-container-high) / <alpha-value>)",
      "surface-container-highest": "rgb(var(--s-surface-container-highest) / <alpha-value>)",
      "surface-alt": "rgb(var(--s-surface-alt) / <alpha-value>)",
      "surface-panel": "rgb(var(--s-surface-panel) / <alpha-value>)",
      "surface-bright": "rgb(var(--s-surface-bright) / <alpha-value>)",
      "on-surface": "rgb(var(--s-on-surface) / <alpha-value>)",
      "on-surface-variant": "rgb(var(--s-on-surface-variant) / <alpha-value>)",
      outline: "rgb(var(--s-outline) / <alpha-value>)",
      "outline-variant": "rgb(var(--s-outline-variant) / <alpha-value>)",
      "inverse-surface": "rgb(var(--s-inverse-surface) / <alpha-value>)",
      "inverse-on-surface": "rgb(var(--s-inverse-on-surface) / <alpha-value>)",
      "inverse-primary": "rgb(var(--s-inverse-primary) / <alpha-value>)",
      error: "rgb(var(--s-error) / <alpha-value>)",
      "on-error": "rgb(var(--s-on-error) / <alpha-value>)",
      "error-container": "rgb(var(--s-error-container) / <alpha-value>)",
      "on-error-container": "rgb(var(--s-on-error-container) / <alpha-value>)",
      cover: "rgb(var(--s-cover) / <alpha-value>)",
      "cover-base": "rgb(var(--s-cover-base) / <alpha-value>)",
    },
  },
});
