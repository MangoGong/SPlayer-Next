import type { SettingCategory } from "@/types/settings-schema";
import HotkeyConfig from "@/components/settings/custom/HotkeyConfig.vue";
import IconMaterialSymbolsKeyboardRounded from "~icons/material-symbols/keyboard-rounded";

const hotkeysCategory: SettingCategory = {
  id: "hotkeys",
  icon: IconMaterialSymbolsKeyboardRounded,
  sections: [
    {
      id: "hotkeys",
      items: [
        {
          key: "hotkeys",
          type: "custom",
          component: HotkeyConfig,
          fullWidth: true,
        },
      ],
    },
  ],
};

export default hotkeysCategory;
