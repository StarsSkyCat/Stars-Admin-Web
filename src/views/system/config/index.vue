<script setup lang="ts">
import { shallowRef } from 'vue';
import { configsApi } from '@/service/api/system';
import { useAuth } from '@/hooks/business/auth';
import ResourcePanel from '@/components/business/resource-panel.vue';
import { configsConfig } from '../shared/resources';

const { hasAuth } = useAuth();
const key = shallowRef('');
const result = shallowRef<Api.Common.RecordData | null>(null);

async function lookup() {
  if (!key.value.trim()) return;
  const { data } = await configsApi.byKey(key.value.trim());
  result.value = data;
}
</script>

<template>
  <div class="min-w-0">
    <ResourcePanel :config="configsConfig">
      <template #toolbar="{ perform }">
        <NButton v-if="hasAuth('sys:config:refresh')" @click="perform(configsApi.refresh)">
          {{ $t('stars.actions.refreshCache') }}
        </NButton>
        <NInputGroup v-if="hasAuth('sys:config:get')">
          <NInput v-model:value="key" :placeholder="$t('stars.fields.key')" @keyup.enter="lookup" />
          <NButton @click="lookup">{{ $t('common.search') }}</NButton>
        </NInputGroup>
      </template>
    </ResourcePanel>
    <NModal
      :show="Boolean(result)"
      preset="card"
      :title="$t('stars.actions.detail')"
      class="max-w-[min(600px,94vw)]"
      @update:show="result = null"
    >
      <p>{{ result?.name }} · {{ result?.key }}</p>
      <pre class="whitespace-pre-wrap break-all">{{ result?.value }}</pre>
    </NModal>
  </div>
</template>
