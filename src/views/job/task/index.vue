<script setup lang="ts">
import { shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { tasksApi } from '@/service/api/job';
import { $t } from '@/locales';
import { options, remark, required, status, statusFilter } from '@/components/business/fields';
import ResourcePanel from '@/components/business/resource-panel.vue';
import type { ResourcePanelConfig } from '@/components/business/resource-types';

const router = useRouter();
const cron = shallowRef('');
const preview = shallowRef<string[] | null>(null);
const checking = shallowRef(false);
const config: ResourcePanelConfig = {
  ...tasksApi,
  title: 'route.job_task',
  permission: 'job:task',
  columns: ['name', 'taskGroup', 'target', 'cron', 'status', 'updatedAt'],
  filters: [{ key: 'name' }, statusFilter],
  fields: [
    required('name'),
    { key: 'taskGroup' },
    required('target'),
    required('cron'),
    { key: 'params', kind: 'textarea', default: '{}' },
    { key: 'misfirePolicy', kind: 'select', default: 2, options: options([1, 'runOnce'], [2, 'nextSchedule']) },
    { key: 'concurrent', kind: 'boolean' },
    remark
  ],
  actions: [
    {
      label: 'status',
      permission: 'job:task:edit',
      fields: [status],
      run: (row, input) => tasksApi.status(row.id, Number(input.status))
    },
    {
      label: 'runTask',
      permission: 'job:task:run',
      confirm: true,
      run: row => tasksApi.run(row.id),
      result: data =>
        $t((data as { state: string }).state === 'queued' ? 'stars.actions.queued' : 'stars.actions.skipped')
    },
    {
      label: 'taskLogs',
      permission: 'job:log:list',
      run: async row => {
        await router.push({ name: 'job_log', query: { taskId: row.id } });
        return false;
      }
    }
  ]
};

async function previewCron() {
  if (!cron.value.trim() || checking.value) return;
  checking.value = true;
  try {
    preview.value = (await tasksApi.next(cron.value.trim())).data;
  } finally {
    checking.value = false;
  }
}
</script>

<template>
  <div class="min-w-0">
    <ResourcePanel :config="config">
      <template #toolbar>
        <NInputGroup>
          <NInput v-model:value="cron" :placeholder="$t('stars.fields.cron')" @keyup.enter="previewCron" />
          <NButton :loading="checking" @click="previewCron">{{ $t('stars.actions.cronPreview') }}</NButton>
        </NInputGroup>
      </template>
    </ResourcePanel>
    <NModal
      :show="preview !== null"
      preset="card"
      :title="$t('stars.actions.cronPreview')"
      class="max-w-[min(600px,94vw)]"
      @update:show="preview = null"
    >
      <NList>
        <NListItem v-for="time in preview" :key="time">{{ new Date(time).toLocaleString() }} · {{ time }}</NListItem>
      </NList>
    </NModal>
  </div>
</template>
