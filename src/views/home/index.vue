<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef } from 'vue';
import { fetchHealth } from '@/service/api/health';
import { useAuthStore } from '@/store/modules/auth';
import { useRouteStore } from '@/store/modules/route';

const auth = useAuthStore();
const routes = useRouteStore();

const shortcuts = computed(() => routes.searchMenus.filter(menu => menu.routeKey !== 'home'));
const ready = shallowRef<boolean | null>(null);
const healthController = new AbortController();

onMounted(async () => {
  const { error } = await fetchHealth('/health/ready', healthController.signal);
  if (!healthController.signal.aborted) ready.value = !error;
});
onScopeDispose(() => healthController.abort());
</script>

<template>
  <NSpace vertical :size="16">
    <NAlert v-if="ready !== null" :type="ready ? 'success' : 'warning'">
      {{ $t(ready ? 'stars.pages.apiReady' : 'stars.pages.apiUnavailable') }}
    </NAlert>
    <NCard :title="$t('page.login.common.welcomeBack', { userName: auth.userInfo.userName })" :bordered="false">
      <div v-if="shortcuts.length" class="flex flex-wrap gap-12px">
        <NButton
          v-for="menu in shortcuts"
          :key="menu.key"
          tag="a"
          :href="menu.routePath"
          @click.prevent="$router.push(menu.routePath)"
        >
          {{ menu.label }}
        </NButton>
      </div>
      <NEmpty v-else :description="$t('stars.auth.noMenus')" />
    </NCard>
  </NSpace>
</template>
