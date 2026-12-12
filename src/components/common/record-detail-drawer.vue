<script setup lang="ts">
interface DetailItem {
  label: string;
  value: string;
}

interface Props {
  title: string;
  items: DetailItem[];
  loading?: boolean;
}

defineProps<Props>();

const show = defineModel<boolean>('show', { required: true });
</script>

<template>
  <NDrawer v-model:show="show" :width="480" class="max-w-full">
    <NDrawerContent :title="title" :native-scrollbar="false" closable>
      <NSpin :show="loading">
        <NDescriptions :column="1" label-placement="left" bordered :label-style="{ width: '34%' }">
          <NDescriptionsItem v-for="item in items" :key="item.label" :label="item.label">
            <span class="whitespace-pre-wrap break-all">{{ item.value }}</span>
          </NDescriptionsItem>
        </NDescriptions>
      </NSpin>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="show = false">{{ $t('common.close') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>
