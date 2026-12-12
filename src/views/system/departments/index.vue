<script setup lang="ts">
import { computed, h, reactive, ref, watch } from 'vue';
import { formatCellValue } from '@/utils/format';
import { departmentsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, statusOptions, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import { useNaiveTable } from '@/hooks/common/table';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import DepartmentOperateDrawer from './modules/department-operate-drawer.vue';

const { hasAuth } = useAuth();

const searchParams = reactive({
  name: '',
  status: null as number | null
});

const { columns, columnChecks, data, loading, scrollX, getData } = useNaiveTable({
  api: () => departmentsApi.tree(),
  transform: response => response.data ?? [],
  columns: (): NaiveUI.TableColumn<Api.System.Department>[] => [
    { type: 'selection', align: 'center', width: 48 },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 180 },
    { key: 'leader', title: $t('stars.fields.leader'), minWidth: 120, render: row => formatCellValue(row.leader) },
    { key: 'phone', title: $t('stars.fields.phone'), minWidth: 130, render: row => formatCellValue(row.phone) },
    {
      key: 'parentId',
      title: $t('stars.fields.parentId'),
      minWidth: 110,
      render: row => formatCellValue(row.parentId)
    },
    { key: 'sort', title: $t('stars.fields.sort'), minWidth: 90, render: row => formatCellValue(row.sort) },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    {
      key: 'operate',
      title: $t('common.action'),
      width: 140,
      fixed: 'right',
      render: row => renderOperate(row)
    }
  ]
});

const expandedRowKeys = ref<string[]>([]);

function isMatch(row: Api.System.Department) {
  const keyword = searchParams.name.trim().toLowerCase();
  const nameMatched =
    !keyword ||
    String(row.name ?? '')
      .toLowerCase()
      .includes(keyword);
  const statusMatched = searchParams.status === null || row.status === searchParams.status;
  return nameMatched && statusMatched;
}

function filterTree(nodes: Api.System.Department[]): Api.System.Department[] {
  return nodes.flatMap(node => {
    const children = filterTree(node.children ?? []);
    if (isMatch(node) || children.length) return [{ ...node, children }];
    return [];
  });
}

function getBranchIds(nodes: Api.System.Department[]): string[] {
  return nodes.flatMap(node => (node.children?.length ? [node.id, ...getBranchIds(node.children)] : []));
}

const treeData = computed(() => filterTree(data.value));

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
} = useResourceOperate(treeData, loading, getData, departmentsApi);

watch(
  treeData,
  nodes => {
    expandedRowKeys.value = getBranchIds(nodes);
  },
  { immediate: true }
);

function expandAll() {
  expandedRowKeys.value = getBranchIds(treeData.value);
}

function collapseAll() {
  expandedRowKeys.value = [];
}

function resetSearch() {
  searchParams.name = '';
  searchParams.status = null;
}

function renderOperate(row: Api.System.Department) {
  const buttons = [];

  if (hasAuth('sys:dept:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:dept:edit') && hasAuth('sys:dept:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('sys:dept:remove')) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.leader'), value: formatCellValue(detail.leader) },
    { label: $t('stars.fields.phone'), value: formatCellValue(detail.phone) },
    { label: $t('stars.fields.parentId'), value: formatCellValue(detail.parentId) },
    { label: $t('stars.fields.sort'), value: formatCellValue(detail.sort) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    }
  ];
});
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NForm
        :model="searchParams"
        inline
        :show-feedback="false"
        label-placement="left"
        class="flex-wrap gap-y-8px"
        @submit.prevent
      >
        <NFormItem :label="$t('stars.fields.name')">
          <NInput v-model:value="searchParams.name" clearable class="!w-180px" :placeholder="$t('stars.fields.name')" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.status')">
          <NSelect
            v-model:value="searchParams.status"
            clearable
            class="!w-140px"
            :options="statusOptions"
            :placeholder="$t('stars.fields.status')"
          />
        </NFormItem>
        <NFormItem>
          <NButton @click="resetSearch">{{ $t('common.reset') }}</NButton>
        </NFormItem>
      </NForm>
      <NSpace vertical :size="12" class="mt-12px">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #prefix>
            <NButton size="small" ghost @click="expandAll">{{ $t('stars.actions.expandAll') }}</NButton>
            <NButton size="small" ghost @click="collapseAll">{{ $t('stars.actions.collapseAll') }}</NButton>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:dept:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:dept:remove')" @positive-click="handleBatchDelete">
              <template #trigger>
                <NButton size="small" ghost type="error" :disabled="!checkedRowKeys.length">
                  <template #icon>
                    <icon-ic-round-delete class="text-icon" />
                  </template>
                  {{ $t('common.batchDelete') }}
                </NButton>
              </template>
              {{ $t('common.confirmDelete') }}
            </NPopconfirm>
          </template>
        </TableHeaderOperation>
        <NDataTable
          v-model:checked-row-keys="checkedRowKeys"
          v-model:expanded-row-keys="expandedRowKeys"
          :columns="columns"
          :data="treeData"
          :loading="loading"
          :pagination="false"
          :scroll-x="scrollX"
          :row-key="rowKey"
        />
      </NSpace>
    </NCard>
    <DepartmentOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
  </div>
</template>
