<script setup lang="ts">
import { $t } from '@/locales';
import DictItemPanel from './modules/dict-item-panel.vue';
import DictTypePanel from './modules/dict-type-panel.vue';
</script>

<template>
  <div class="min-w-0">
    <ResourcePage>
      <NTabs type="line" :theme-overrides="{ tabGapMediumLine: '16px' }" :pane-style="{ paddingTop: '18px' }">
        <NTabPane name="types" :tab="$t('stars.pages.dictionaryTypes')">
          <DictTypePanel />
        </NTabPane>
        <NTabPane name="items" :tab="$t('stars.pages.dictionaryItems')">
          <DictItemPanel />
        </NTabPane>
      </NTabs>
    </ResourcePage>
  </div>
</template>
