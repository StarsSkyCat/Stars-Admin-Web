<script setup lang="ts">
import { shallowRef } from 'vue';
import { fetchDictionary, refreshDictionaryCache } from '@/service/api/system';
import { useAuth } from '@/hooks/business/auth';
import ResourcePanel from '@/components/business/resource-panel.vue';
import { dictionaryItemsConfig, dictionaryTypesConfig } from '../shared/resources';

const { hasAuth } = useAuth();
const type = shallowRef('');
const entries = shallowRef<Api.Common.RecordData[] | null>(null);

async function lookup() {
  if (!type.value.trim()) return;
  const { data } = await fetchDictionary(type.value.trim());
  entries.value = data;
}
</script>

<template>
  <div class="min-w-0">
    <NTabs type="line">
      <NTabPane name="types" :tab="$t('stars.pages.dictionaryTypes')">
        <ResourcePanel :config="dictionaryTypesConfig">
          <template #toolbar="{ perform }">
            <NButton v-if="hasAuth('sys:dict:refresh')" @click="perform(refreshDictionaryCache)">
              {{ $t('stars.actions.refreshCache') }}
            </NButton>
          </template>
        </ResourcePanel>
      </NTabPane>
      <NTabPane name="items" :tab="$t('stars.pages.dictionaryItems')">
        <ResourcePanel :config="dictionaryItemsConfig">
          <template #toolbar>
            <NInputGroup>
              <NInput v-model:value="type" :placeholder="$t('stars.fields.dictType')" @keyup.enter="lookup" />
              <NButton @click="lookup">{{ $t('stars.actions.activeDictionary') }}</NButton>
            </NInputGroup>
          </template>
        </ResourcePanel>
      </NTabPane>
    </NTabs>
    <NModal
      :show="entries !== null"
      preset="card"
      :title="$t('stars.actions.activeDictionary')"
      class="max-w-[min(600px,94vw)]"
      @update:show="entries = null"
    >
      <NEmpty v-if="!entries?.length" />
      <NList v-else>
        <NListItem v-for="entry in entries" :key="entry.id">{{ entry.label }} · {{ entry.value }}</NListItem>
      </NList>
    </NModal>
  </div>
</template>
