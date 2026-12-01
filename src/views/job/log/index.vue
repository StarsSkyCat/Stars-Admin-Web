<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { taskLogsApi } from '@/service/api/job';
import { useAuth } from '@/hooks/business/auth';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { ResourcePanelConfig } from '@/components/business/resource-types';

const route = useRoute();
const { hasAuth } = useAuth();
const config = computed<ResourcePanelConfig>(() => ({
  title: 'route.job_log',
  permission: 'job:log',
  list: taskLogsApi.list,
  columns: ['taskId', 'name', 'taskGroup', 'target', 'status', 'errorCode', 'costMs', 'startedAt'],
  filters: [{ key: 'taskId' }, { key: 'status', kind: 'number' }],
  initialQuery: { taskId: typeof route.query.taskId === 'string' ? route.query.taskId : undefined }
}));
</script>

<template>
  <ResourcePanel :config="config">
    <template #toolbar="{ perform }">
      <NPopconfirm v-if="hasAuth('job:log:remove')" @positive-click="perform(taskLogsApi.clean)">
        <template #trigger><NButton type="error" secondary>{{ $t('stars.actions.clean') }}</NButton></template>
        {{ $t('stars.actions.confirmOperation') }}
      </NPopconfirm>
    </template>
  </ResourcePanel>
</template>
