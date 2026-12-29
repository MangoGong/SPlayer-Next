<script setup lang="ts">
defineOptions({ name: "StreamingIndex" });

import type { DropdownMenuItem } from "@/components/ui/SDropdownMenu.vue";
import type { SSelectOption } from "@/components/ui/SSelect.vue";
import { useStreamingStore } from "@/stores/streaming";
import { useSettingsDialog } from "@/settings/useSettingsDialog";
import IconMaterialSymbolsDnsRounded from "~icons/material-symbols/dns-rounded";
import IconMaterialSymbolsRefreshRounded from "~icons/material-symbols/refresh-rounded";
import IconMaterialSymbolsMoreHorizRounded from "~icons/material-symbols/more-horiz-rounded";
import IconMaterialSymbolsSettingsRounded from "~icons/material-symbols/settings-rounded";
import IconMaterialSymbolsElectricalServicesRounded from "~icons/material-symbols/electrical-services-rounded";
import IconMaterialSymbolsPowerOffRounded from "~icons/material-symbols/power-off-rounded";
import IconMaterialSymbolsMusicNoteRounded from "~icons/material-symbols/music-note-rounded";
import IconMaterialSymbolsAlbumRounded from "~icons/material-symbols/album-rounded";
import IconMaterialSymbolsPersonRounded from "~icons/material-symbols/person-rounded";
import IconMaterialSymbolsQueueMusicRounded from "~icons/material-symbols/queue-music-rounded";

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const streaming = useStreamingStore();
const {
  servers,
  activeServerId,
  activeServer,
  isConnected,
  connectionStatus,
  loading,
  syncError,
  songs,
  albums,
  artists,
  playlists,
} = storeToRefs(streaming);
const settingsDialog = useSettingsDialog();

streaming.init();

const tabs = computed(() => [
  { key: "/streaming/songs", label: t("streaming.tabs.songs") },
  { key: "/streaming/albums", label: t("streaming.tabs.albums") },
  { key: "/streaming/artists", label: t("streaming.tabs.artists") },
  { key: "/streaming/playlists", label: t("streaming.tabs.playlists") },
]);

const activeTab = computed(() => {
  for (const tab of tabs.value) {
    if (route.path.startsWith(tab.key)) return tab.key;
  }
  return "/streaming/songs";
});

const switchTab = (key: string): void => {
  router.push(key);
};

/** 当前 tab 的图标 + 数量 */
const countMeta = computed(() => {
  switch (activeTab.value) {
    case "/streaming/albums":
      return {
        icon: IconMaterialSymbolsAlbumRounded,
        text: t("common.totalAlbums", { count: albums.value.length }),
      };
    case "/streaming/artists":
      return {
        icon: IconMaterialSymbolsPersonRounded,
        text: t("common.totalArtists", { count: artists.value.length }),
      };
    case "/streaming/playlists":
      return {
        icon: IconMaterialSymbolsQueueMusicRounded,
        text: t("common.totalPlaylists", { count: playlists.value.length }),
      };
    case "/streaming/songs":
    default:
      return {
        icon: IconMaterialSymbolsMusicNoteRounded,
        text: t("common.totalSongs", { count: songs.value.length }),
      };
  }
});

/** 服务器选项 */
const serverOptions = computed<SSelectOption[]>(() =>
  servers.value.map((s) => ({ value: s.id, label: s.name })),
);

const handleServerSelect = async (value: string | number | boolean): Promise<void> => {
  const id = String(value);
  if (id !== activeServerId.value) await streaming.setActiveServer(id);
};

const goToSettings = (): void => {
  settingsDialog.show("mediaSource");
};

/** 重连当前激活服务器 */
const reconnecting = ref(false);
const handleReconnect = async (): Promise<void> => {
  if (!activeServerId.value || reconnecting.value) return;
  reconnecting.value = true;
  try {
    await streaming.connectToServer(activeServerId.value);
  } finally {
    reconnecting.value = false;
  }
};

/** 刷新当前 tab 数据 */
const refreshKey = ref(0);
const handleRefresh = (): void => {
  refreshKey.value++;
};

provide("streamingRefreshKey", refreshKey);

const moreMenuItems = computed<DropdownMenuItem[]>(() => [
  {
    key: "settings",
    label: t("streaming.actions.settings"),
    icon: IconMaterialSymbolsSettingsRounded,
  },
]);

const handleMoreMenu = (key: string): void => {
  if (key === "settings") goToSettings();
};
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- 顶栏 -->
    <div class="shrink-0 px-5 pb-2">
      <div class="flex items-center justify-between mt-2 mb-4 gap-4">
        <!-- 标题 + 数量统计 -->
        <div class="flex items-baseline gap-4 min-w-0">
          <h1 class="text-3xl font-bold text-on-surface shrink-0 text-balance">
            {{ t("nav.streaming") }}
          </h1>
          <Transition name="fade" mode="out-in">
            <span
              v-if="activeServer"
              :key="activeTab"
              class="flex items-center gap-1.5 text-sm text-on-surface-variant/50 truncate"
            >
              <component :is="countMeta.icon" class="size-3.5 shrink-0" />
              {{ countMeta.text }}
            </span>
          </Transition>
        </div>
        <div v-if="activeServer" class="flex items-center gap-2 shrink-0">
          <div class="w-44">
            <SSelect
              :model-value="activeServerId ?? ''"
              :options="serverOptions"
              round
              :disabled="loading || reconnecting || servers.length <= 1"
              @update:model-value="handleServerSelect"
            />
          </div>
          <SButton
            variant="secondary"
            circle
            :disabled="!isConnected || loading"
            @click="handleRefresh"
          >
            <template #icon>
              <IconMaterialSymbolsRefreshRounded :class="{ 'animate-spin': loading }" />
            </template>
          </SButton>
          <SDropdownMenu :items="moreMenuItems" align="end" @select="handleMoreMenu">
            <template #trigger>
              <SButton variant="secondary" circle>
                <template #icon>
                  <IconMaterialSymbolsMoreHorizRounded />
                </template>
              </SButton>
            </template>
          </SDropdownMenu>
        </div>
      </div>
      <!-- Tabs -->
      <STabs :model-value="activeTab" :tabs="tabs" @update:model-value="switchTab" />
      <div v-if="syncError" role="alert" class="text-xs text-red-500 mt-2">{{ syncError }}</div>
    </div>
    <!-- 空状态：未配置服务器 -->
    <div v-if="servers.length === 0" class="flex-1 flex items-center justify-center">
      <div class="text-center text-on-surface-variant/60">
        <IconMaterialSymbolsDnsRounded class="size-12 mx-auto mb-3 opacity-30" />
        <div class="text-sm mb-1">{{ t("streaming.empty.noServer") }}</div>
        <div class="text-xs mb-4 opacity-70">{{ t("streaming.empty.addHint") }}</div>
        <SButton type="primary" variant="secondary" @click="goToSettings">
          {{ t("streaming.empty.goToSettings") }}
        </SButton>
      </div>
    </div>
    <!-- 已配置服务器但未连接 -->
    <div v-else-if="!isConnected" class="flex-1 flex items-center justify-center">
      <div class="text-center text-on-surface-variant/60 max-w-md px-6">
        <IconMaterialSymbolsPowerOffRounded class="size-12 mx-auto mb-3 opacity-30" />
        <div class="text-sm mb-1">{{ t("streaming.empty.notConnected") }}</div>
        <div
          v-if="connectionStatus.error"
          class="text-xs mb-4 px-3 py-2 rounded-md bg-red-500/10 text-red-500 break-all text-left"
        >
          <div v-if="connectionStatus.errorCode" class="font-medium mb-0.5">
            {{ t(`streaming.errorCode.${connectionStatus.errorCode}`) }}
          </div>
          {{ connectionStatus.error }}
        </div>
        <div v-else class="text-xs mb-4 opacity-70">
          {{ activeServer?.name }}
        </div>
        <SButton
          type="primary"
          variant="secondary"
          :loading="reconnecting"
          @click="handleReconnect"
        >
          <template #icon>
            <IconMaterialSymbolsElectricalServicesRounded />
          </template>
          {{ t("streaming.server.connect") }}
        </SButton>
      </div>
    </div>
    <!-- 子路由 -->
    <div v-else class="flex-1 min-h-0">
      <router-view v-slot="{ Component }">
        <KeepAlive
          :max="4"
          :include="['StreamingSongs', 'StreamingAlbums', 'StreamingArtists', 'StreamingPlaylists']"
        >
          <component :is="Component" />
        </KeepAlive>
      </router-view>
    </div>
  </div>
</template>
