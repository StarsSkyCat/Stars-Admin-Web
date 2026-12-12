<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef } from 'vue';
import { useIntervalFn, useNow } from '@vueuse/core';
import { fetchHealth } from '@/service/api/health';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuthStore } from '@/store/modules/auth';
import { useRouteStore } from '@/store/modules/route';

const app = useAppStore();
const now = useNow({ scheduler: callback => useIntervalFn(callback, 60000) });
const date = computed(() => now.value.toLocaleDateString(app.locale, { dateStyle: 'full' }));
const auth = useAuthStore();
const routes = useRouteStore();

const shortcuts = computed(() => routes.searchMenus.filter(menu => menu.routeKey !== 'home'));
const ready = shallowRef<boolean | null>(null);
const healthController = new AbortController();

const displayName = computed(() => auth.userInfo.userName);
const keyword = shallowRef('');
const matches = computed(() =>
  shortcuts.value.filter(menu => menu.label.toLowerCase().includes(keyword.value.trim().toLowerCase()))
);

function countMenus(menus: Api.Auth.Menu[]): number {
  return menus.reduce((total, menu) => total + 1 + countMenus(menu.children ?? []), 0);
}

const stats = computed(() => {
  const profile = auth.profile;

  return [
    {
      icon: 'mdi:view-dashboard-outline',
      tone: 'bg-primary/10 text-primary',
      label: $t('stars.pages.menuCount'),
      value: countMenus(profile?.menus ?? [])
    },
    {
      icon: 'mdi:account-group-outline',
      tone: 'bg-success/10 text-success',
      label: $t('stars.pages.roleCount'),
      value: profile?.roleIds.length ?? 0
    },
    {
      icon: 'mdi:key-variant',
      tone: 'bg-warning/10 text-warning',
      label: $t('stars.pages.permissionCount'),
      value: profile?.permissions.length ?? 0
    }
  ];
});

onMounted(async () => {
  const { error } = await fetchHealth('/health/ready', healthController.signal);
  if (!healthController.signal.aborted) ready.value = !error;
});

onScopeDispose(() => healthController.abort());
</script>

<template>
  <div class="min-w-0 flex flex-col gap-18px">
    <section
      class="welcome flex flex-col items-start justify-center gap-12px rounded-14px px-32px py-28px text-white lt-sm:p-20px"
    >
      <div class="flex-y-center gap-8px opacity-85">
        <icon-mdi-calendar-blank-outline class="text-18px" />
        {{ date }}
      </div>
      <h1 class="max-w-full break-words text-28px font-bold leading-tight lt-sm:text-22px">
        {{ $t('page.login.common.welcomeBack', { userName: displayName }) }}
      </h1>
      <div class="max-w-full flex flex-wrap items-center gap-12px">
        <span v-if="auth.profile?.nickname" class="truncate opacity-85">{{ auth.profile.username }}</span>
        <span
          v-if="ready !== null"
          class="inline-flex items-center gap-7px rounded-full bg-black/20 px-10px py-4px text-13px"
        >
          <span class="size-7px rounded-full" :class="ready ? 'bg-emerald-300' : 'bg-amber-300'" />
          {{ $t(ready ? 'stars.pages.apiReady' : 'stars.pages.apiUnavailable') }}
        </span>
      </div>
    </section>
    <section :aria-label="$t('stars.pages.overview')" class="overview grid grid-cols-3 gap-16px lt-sm:gap-8px">
      <NCard v-for="stat in stats" :key="stat.label" class="card-wrapper">
        <div class="flex items-center gap-16px lt-sm:flex-col lt-sm:gap-4px lt-sm:py-6px lt-sm:text-center">
          <div
            class="size-46px flex-center shrink-0 rounded-12px text-24px lt-sm:size-32px lt-sm:text-18px"
            :class="stat.tone"
          >
            <SvgIcon :icon="stat.icon" />
          </div>
          <div>
            <div class="stat-label opacity-70 lt-sm:text-12px">{{ stat.label }}</div>
            <CountTo :end-value="stat.value" class="text-28px font-650 leading-tight lt-sm:text-22px" />
          </div>
        </div>
      </NCard>
    </section>
    <NCard class="card-wrapper">
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-12px">
          <span>{{ $t('stars.pages.shortcuts') }}</span>
          <NInput
            v-if="shortcuts.length > 6"
            v-model:value="keyword"
            clearable
            class="min-w-110px flex-1 font-normal !max-w-220px"
            :placeholder="$t('stars.pages.shortcutSearch')"
          >
            <template #prefix><icon-mdi-magnify class="text-18px opacity-60" /></template>
          </NInput>
        </div>
      </template>
      <div v-if="matches.length" class="grid grid-cols-[repeat(auto-fill,minmax(min(220px,100%),1fr))] gap-12px">
        <NButton v-for="menu in matches" :key="menu.key" class="shortcut" @click="$router.push(menu.routePath)">
          <span class="size-34px flex-center shrink-0 rounded-8px bg-primary/8 text-19px text-primary">
            <component :is="menu.icon" v-if="menu.icon" />
            <icon-mdi-view-grid-outline v-else />
          </span>
          <span class="truncate">{{ menu.label }}</span>
          <icon-mdi-chevron-right class="ml-auto shrink-0 text-18px opacity-45" />
        </NButton>
      </div>
      <NEmpty v-else class="py-30px" :description="$t(shortcuts.length ? 'common.noData' : 'stars.auth.noMenus')" />
    </NCard>
  </div>
</template>

<style scoped>
.welcome {
  background:
    linear-gradient(100deg, #202864 15%, #293480 max(40%, calc(100% - 565px)), transparent 81%),
    #232974 url('@/assets/imgs/starlake.svg') right 65% / min(62%, 600px) auto no-repeat;
}

.shortcut {
  height: 64px;
  min-width: 0;
}

.shortcut :deep(.n-button__content) {
  width: 100%;
  gap: 12px;
}

@media (max-width: 640px) {
  .overview {
    --panel-padding: 7px;
  }

  .stat-label {
    min-height: 3em;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .welcome {
    background-image: linear-gradient(95deg, #202864 8%, #202864aa 64%, #20286425), url('@/assets/imgs/starlake.svg');
    background-size: cover;
    background-position: center 60%;
  }
}
</style>
