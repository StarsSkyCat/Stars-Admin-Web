<script setup lang="ts">
import { $t } from '@/locales';
import DictItemPanel from './modules/dict-item-panel.vue';
import DictTypePanel from './modules/dict-type-panel.vue';
</script>

<template>
  <div class="min-w-0">
    <NTabs type="line">
      <NTabPane name="types" :tab="$t('stars.pages.dictionaryTypes')">
        <DictTypePanel />
      </NTabPane>
      <NTabPane name="items" :tab="$t('stars.pages.dictionaryItems')">
        <DictItemPanel />
      </NTabPane>
    </NTabs>
  </div>
</template>
