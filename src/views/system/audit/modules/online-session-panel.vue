<script setup lang="ts">
import { h } from 'vue';
import { NPopconfirm } from 'naive-ui';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { onlineApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { usePagedTable } from '@/hooks/business/table';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';

const { hasAuth } = useAuth();

const rowKey = (row: Api.System.OnlineSession) => row.sid;

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData } = usePagedTable({
  list: onlineApi.list,
  columns: (): NaiveUI.TableColumn<Api.System.OnlineSession>[] => [
    {
      key: 'username',
      title: $t('stars.fields.username'),
      minWidth: 120,
      render: row => formatCellValue(row.username)
    },
    {
      key: 'userId',
      title: $t('stars.fields.userId'),
      minWidth: 120,
      render: row => formatCellValue(row.userId)
    },
    { key: 'ip', title: $t('stars.fields.ip'), minWidth: 130, render: row => formatCellValue(row.ip) },
    {
      key: 'browser',
      title: $t('stars.fields.browser'),
      minWidth: 160,
      render: row => formatCellValue(row.browser)
    },
    {
      key: 'loginAt',
      title: $t('stars.fields.loginAt'),
      minWidth: 170,
      render: row => formatDateTime(row.loginAt)
    },
    {
      key: 'lastSeenAt',
      title: $t('stars.fields.lastSeenAt'),
      minWidth: 170,
      render: row => formatDateTime(row.lastSeenAt)
    },
    {
      key: 'operate',
      title: $t('common.action'),
      width: 80,
      fixed: 'right',
      render: row => renderOperate(row)
    }
  ]
});

function renderOperate(row: Api.System.OnlineSession) {
  const buttons = [];

  if (hasAuth('sys:audit:forceLogout')) {
    buttons.push(
      h(
        NPopconfirm,
        { onPositiveClick: () => handleForceLogout(row) },
        {
          trigger: () =>
            h(PopoverTriggerIcon, { icon: 'mdi:lock-outline', tooltipContent: $t('stars.actions.forceLogout') }),
          default: () => $t('stars.actions.confirmOperation')
        }
      )
    );
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

async function handleForceLogout(row: Api.System.OnlineSession) {
  const { error } = await onlineApi.logout(String(row.userId));
  if (error) return;
  window.$message?.success($t('stars.actions.completed'));
  await getData();
}
</script>

<template>
  <div class="min-w-0">
    <NSpace vertical :size="12">
      <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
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
