<script setup lang="ts">
import { reactive, ref } from 'vue';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { auditLogsApi } from '@/service/api/system';
import { getBusinessErrorLabel } from '@/service/request/shared';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { rowKey, usePagedTable } from '@/hooks/business/table';

const { hasAuth } = useAuth();

const logsApi = auditLogsApi('login');

const searchParams = reactive({
  username: '',
  status: null as number | null
});

const exporting = ref(false);

function renderResultCode(code: unknown) {
  if (typeof code !== 'number') return formatCellValue(code);
  if (code === 0) return $t('stars.actions.completed');
  return getBusinessErrorLabel(code) ?? String(code);
}

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search, getFilters } = usePagedTable({
  list: logsApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.System.LoginLog>[] => [
    {
      key: 'username',
      title: $t('stars.fields.username'),
      minWidth: 120,
      render: row => formatCellValue(row.username)
    },
    { key: 'ip', title: $t('stars.fields.ip'), minWidth: 130, render: row => formatCellValue(row.ip) },
    {
      key: 'status',
      title: $t('stars.fields.status'),
      minWidth: 90,
      render: row => formatCellValue(row.status)
    },
    {
      key: 'resultCode',
      title: $t('stars.fields.resultCode'),
      minWidth: 160,
      render: row => renderResultCode(row.resultCode)
    },
    { key: 'msg', title: $t('stars.fields.msg'), minWidth: 200, render: row => formatCellValue(row.msg) },
    {
      key: 'loginAt',
      title: $t('stars.fields.loginAt'),
      minWidth: 170,
      render: row => formatDateTime(row.loginAt)
    }
  ]
});

function resetSearch() {
  searchParams.username = '';
  searchParams.status = null;
  void search();
}

async function handleExport() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    await logsApi.export(getFilters());
  } finally {
    exporting.value = false;
  }
}

async function handleClean() {
  const { error } = await logsApi.clean();
  if (error) return;
  window.$message?.success($t('stars.actions.completed'));
  await getData();
}
</script>

<template>
  <div class="min-w-0">
    <NForm
      :model="searchParams"
      inline
      :show-feedback="false"
      label-placement="left"
      class="flex-wrap gap-y-8px"
      @submit.prevent="search"
    >
      <NFormItem :label="$t('stars.fields.username')">
        <NInput
          v-model:value="searchParams.username"
          clearable
          class="!w-180px"
          :placeholder="$t('stars.fields.username')"
        />
      </NFormItem>
      <NFormItem :label="$t('stars.fields.status')">
        <NInputNumber
          v-model:value="searchParams.status"
          clearable
          class="!w-140px"
          :placeholder="$t('stars.fields.status')"
        />
      </NFormItem>
      <NFormItem>
        <NSpace :size="8">
          <NButton type="primary" attr-type="submit">{{ $t('common.search') }}</NButton>
          <NButton @click="resetSearch">{{ $t('common.reset') }}</NButton>
        </NSpace>
      </NFormItem>
    </NForm>
    <NSpace vertical :size="12" class="mt-12px">
      <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
        <template #prefix>
          <NButton
            v-if="hasAuth('sys:audit:loginExport')"
            size="small"
            ghost
            :loading="exporting"
            @click="handleExport"
          >
            {{ $t('stars.actions.export') }}
          </NButton>
          <NPopconfirm v-if="hasAuth('sys:audit:loginClean')" @positive-click="handleClean">
            <template #trigger>
              <NButton size="small" ghost type="error">{{ $t('stars.actions.clean') }}</NButton>
            </template>
            {{ $t('stars.actions.confirmOperation') }}
          </NPopconfirm>
        </template>
        <template #default />
      </TableHeaderOperation>
      <NDataTable
        remote
        :columns="columns"
        :data="data"
        :loading="loading"
        :pagination="mobilePagination"
        :scroll-x="scrollX"
        :row-key="rowKey"
      />
    </NSpace>
  </div>
</template>
