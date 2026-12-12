<script setup lang="ts">
import { computed, h, reactive, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { NDropdown, NPopconfirm } from 'naive-ui';
import type { DropdownOption } from 'naive-ui';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { tasksApi } from '@/service/api/job';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, statusOptions, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import TaskOperateDrawer from './modules/task-operate-drawer.vue';
import TaskStatusDrawer from './modules/task-status-drawer.vue';

type TaskActionKind = 'status' | 'logs';

const router = useRouter();
const { hasAuth } = useAuth();

const searchParams = reactive({
  name: '',
  status: null as number | null
});

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search } = usePagedTable({
  list: tasksApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.Job.Task>[] => [
    { type: 'selection', align: 'center', width: 48 },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 140, render: row => formatCellValue(row.name) },
    {
      key: 'taskGroup',
      title: $t('stars.fields.taskGroup'),
      minWidth: 120,
      render: row => formatCellValue(row.taskGroup)
    },
    { key: 'target', title: $t('stars.fields.target'), minWidth: 180, render: row => formatCellValue(row.target) },
    { key: 'cron', title: $t('stars.fields.cron'), minWidth: 180, render: row => formatCellValue(row.cron) },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    {
      key: 'updatedAt',
      title: $t('stars.fields.updatedAt'),
      minWidth: 170,
      render: row => formatDateTime(row.updatedAt)
    },
    {
      key: 'operate',
      title: $t('common.action'),
      align: 'center',
      width: 220,
      fixed: 'right',
      render: row => renderOperate(row)
    }
  ]
});

const {
  drawerVisible,
  openEdit,
  openDetail,
  detailVisible,
  detailLoading,
  detailRecord,
  operateType,
  editingData,
  handleAdd,
  checkedRowKeys,
  removeRows,
  handleBatchDelete
} = useResourceOperate(data, loading, getData, tasksApi);

const statusVisible = ref(false);
const statusRow = shallowRef<Api.Job.Task | null>(null);

const cron = shallowRef('');
const preview = shallowRef<string[] | null>(null);
const checking = shallowRef(false);

function moreOptions(): DropdownOption[] {
  const options: DropdownOption[] = [];
  if (hasAuth('job:task:edit')) {
    options.push({ label: $t('stars.actions.status'), key: 'status' });
  }
  if (hasAuth('job:log:list')) {
    options.push({ label: $t('stars.actions.taskLogs'), key: 'logs' });
  }
  return options;
}

function renderOperate(row: Api.Job.Task) {
  const buttons = [];

  if (hasAuth('job:task:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('job:task:edit') && hasAuth('job:task:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('job:task:run')) {
    buttons.push(
      h(
        NPopconfirm,
        { onPositiveClick: () => runTask(row) },
        {
          trigger: () => h(PopoverTriggerIcon, { icon: 'mdi:console', tooltipContent: $t('stars.actions.runTask') }),
          default: () => $t('stars.actions.confirmOperation')
        }
      )
    );
  }

  const options = moreOptions();
  if (options.length) {
    buttons.push(
      h(
        NDropdown,
        {
          options,
          trigger: 'click',
          onSelect: (key: string) => openAction(key as TaskActionKind, row)
        },
        {
          default: () => h(PopoverTriggerIcon, { icon: 'mdi:dots-horizontal', tooltipContent: $t('common.operate') })
        }
      )
    );
  }

  if (hasAuth('job:task:remove')) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

function resetSearch() {
  searchParams.name = '';
  searchParams.status = null;
  void search();
}

function openAction(kind: TaskActionKind, row: Api.Job.Task) {
  if (kind === 'status') {
    statusRow.value = row;
    statusVisible.value = true;
    return;
  }
  router.push({ name: 'job_log', query: { taskId: row.id } });
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.taskGroup'), value: formatCellValue(detail.taskGroup) },
    { label: $t('stars.fields.target'), value: formatCellValue(detail.target) },
    { label: $t('stars.fields.cron'), value: formatCellValue(detail.cron) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.updatedAt'), value: formatDateTime(detail.updatedAt) }
  ];
});

async function runTask(row: Api.Job.Task) {
  const { data: result, error } = await tasksApi.run(row.id);
  if (error) return;
  window.$message?.success($t(result?.state === 'queued' ? 'stars.actions.queued' : 'stars.actions.skipped'));
  await getData();
}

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
    <ResourcePage>
      <TableFilters :model="searchParams" :loading="loading" @search="search" @reset="resetSearch">
        <NFormItem :label="$t('stars.fields.name')">
          <NInput v-model:value="searchParams.name" clearable :placeholder="$t('stars.fields.name')" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.status')">
          <NSelect
            v-model:value="searchParams.status"
            clearable
            :options="statusOptions"
            :placeholder="$t('stars.fields.status')"
          />
        </NFormItem>
      </TableFilters>

      <TableHeaderOperation
        v-model:columns="columnChecks"
        :loading="loading"
        :can-add="hasAuth('job:task:add')"
        :can-delete="hasAuth('job:task:remove')"
        :selected-count="checkedRowKeys.length"
        @refresh="getData"
        @add="handleAdd"
        @delete="handleBatchDelete"
      >
        <NInputGroup class="max-w-340px">
          <NInput
            v-model:value="cron"
            clearable
            :input-props="{ 'aria-label': $t('stars.fields.cron') }"
            placeholder="0 0 9 * * *"
            @keyup.enter="previewCron"
          />
          <NButton :loading="checking" @click="previewCron">{{ $t('stars.actions.cronPreview') }}</NButton>
        </NInputGroup>
      </TableHeaderOperation>
      <NDataTable
        v-model:checked-row-keys="checkedRowKeys"
        remote
        :columns="columns"
        :data="data"
        :loading="loading"
        :pagination="mobilePagination"
        :scroll-x="scrollX"
        :row-key="rowKey"
      />
    </ResourcePage>
    <TaskOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <TaskStatusDrawer v-model:show="statusVisible" :row="statusRow" @submitted="getData" />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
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
