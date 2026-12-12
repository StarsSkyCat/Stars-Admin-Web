<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef } from 'vue';
import { fetchHealth } from '@/service/api/health';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useRouteStore } from '@/store/modules/route';

const auth = useAuthStore();
const routes = useRouteStore();

const shortcuts = computed(() => routes.searchMenus.filter(menu => menu.routeKey !== 'home'));
const ready = shallowRef<boolean | null>(null);
const healthController = new AbortController();

const displayName = computed(() => auth.userInfo.userName);
const avatarText = computed(() => Array.from(displayName.value).slice(0, 2).join('').toUpperCase());

function countMenus(menus: Api.Auth.Menu[]): number {
  return menus.reduce((total, menu) => total + 1 + countMenus(menu.children ?? []), 0);
}

const stats = computed(() => {
  const profile = auth.profile;

  return [
    { label: $t('stars.pages.menuCount'), value: countMenus(profile?.menus ?? []) },
    { label: $t('stars.pages.roleCount'), value: profile?.roleIds.length ?? 0 },
    { label: $t('stars.pages.permissionCount'), value: profile?.permissions.length ?? 0 }
  ];
});

onMounted(async () => {
  const { error } = await fetchHealth('/health/ready', healthController.signal);
  if (!healthController.signal.aborted) ready.value = !error;
});

onScopeDispose(() => healthController.abort());
</script>

<template>
  <NSpace vertical :size="16">
    <NCard :bordered="false" class="card-wrapper">
      <div class="flex flex-wrap items-center justify-between gap-16px">
        <div class="flex min-w-0 items-center gap-16px">
          <NAvatar round :size="60" class="shrink-0 bg-primary/12 text-primary">{{ avatarText }}</NAvatar>
          <div class="min-w-0">
            <h1 class="break-words text-22px font-650 leading-tight">
              {{ $t('page.login.common.welcomeBack', { userName: displayName }) }}
            </h1>
            <p v-if="auth.profile && auth.profile.nickname" class="mt-4px truncate text-sm opacity-75">
              {{ auth.profile.username }}
            </p>
          </div>
        </div>
        <NTag v-if="ready !== null" :bordered="false" :type="ready ? 'success' : 'warning'">
          {{ $t(ready ? 'stars.pages.apiReady' : 'stars.pages.apiUnavailable') }}
        </NTag>
      </div>
    </NCard>

    <NCard :bordered="false" class="card-wrapper" :title="$t('stars.pages.overview')">
      <div class="grid gap-12px sm:grid-cols-3">
        <div v-for="stat in stats" :key="stat.label" class="rounded-8px bg-primary/6 px-16px py-12px">
          <div class="text-sm opacity-75">{{ stat.label }}</div>
          <CountTo :end-value="stat.value" class="text-26px font-650" />
        </div>
      </div>
    </NCard>

    <NCard :bordered="false" class="card-wrapper" :title="$t('stars.pages.shortcuts')">
      <div v-if="shortcuts.length" class="grid gap-12px sm:grid-cols-2 lg:grid-cols-3">
        <NButton
          v-for="menu in shortcuts"
          :key="menu.key"
          secondary
          class="!h-48px !justify-start"
          @click="$router.push(menu.routePath)"
        >
          <template #icon>
            <component :is="menu.icon" v-if="menu.icon" />
          </template>
          {{ menu.label }}
        </NButton>
      </div>
      <NEmpty v-else :description="$t('stars.auth.noMenus')" />
    </NCard>
  </NSpace>
</template>
